import os
import sys
import pandas as pd
from datetime import datetime
from werkzeug.security import generate_password_hash

# Add backend directory to sys.path to import modules
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))

from app import create_app
from extensions import db
from models import Book, User, BorrowRecord, Log

def load_data():
    app = create_app()
    with app.app_context():
        # Create tables
        db.create_all()

        datasets_dir = os.path.join(app.config['SQLALCHEMY_DATABASE_URI'].replace('sqlite:///', ''), '..', '..', 'datasets')
        datasets_dir = os.path.abspath(datasets_dir)
        
        books_file = os.path.join(datasets_dir, 'books_availability_dataset.xlsx')
        records_file = os.path.join(datasets_dir, 'student_library_borrow_records_dataset.xlsx')
        
        # 1. Load Admin and dummy user if none exists
        if User.query.filter_by(username='admin').first() is None:
            admin = User(
                username='admin',
                password_hash=generate_password_hash('admin123'),
                role='admin',
                department='Administration'
            )
            db.session.add(admin)
            print("Added admin user (admin / admin123)")

        if User.query.filter_by(username='student1').first() is None:
            student = User(
                username='student1',
                password_hash=generate_password_hash('student123'),
                role='student',
                department='Computer Science',
                year_of_study=2
            )
            db.session.add(student)
            print("Added student user (student1 / student123)")

        db.session.commit()

        # 2. Load Books
        if Book.query.count() == 0 and os.path.exists(books_file):
            print(f"Loading books from {books_file}...")
            df_books = pd.read_excel(books_file)
            df_books.columns = [c.lower().strip() for c in df_books.columns]
            # Ensure unique IDs
            if 'book_id' in df_books.columns:
                df_books = df_books.drop_duplicates(subset=['book_id'])
            for _, row in df_books.iterrows():
                book = Book(
                    book_id=str(row.get('book_id', '')),
                    title=str(row.get('title', '')),
                    author=str(row.get('author', '')),
                    category=str(row.get('category', '')),
                    publisher=str(row.get('publisher', '')),
                    year=int(row.get('publication_year', row.get('year', row.get('publish_year', 0)))) if pd.notna(row.get('publication_year', row.get('year', row.get('publish_year')))) else None,
                    available_copies=int(row.get('copies_available', row.get('available_copies', 1))) if pd.notna(row.get('copies_available', row.get('available_copies'))) else 1,
                    total_copies=int(row.get('copies_total', row.get('total_copies', 1))) if pd.notna(row.get('copies_total', row.get('total_copies'))) else 1,
                    rating=float(row.get('avg_rating', row.get('rating', row.get('user_rating', 0.0)))) if pd.notna(row.get('avg_rating', row.get('rating', row.get('user_rating')))) else 0.0,
                    description=str(row.get('short_description', row.get('description', '')))
                )
                db.session.add(book)
            db.session.commit()
            print(f"Loaded {df_books.shape[0]} books.")

        # 3. Load Borrow Records
        if BorrowRecord.query.count() == 0 and os.path.exists(records_file):
            print(f"Loading borrow records from {records_file}...")
            df_records = pd.read_excel(records_file)
            df_records.columns = [c.lower().strip() for c in df_records.columns]
            if 'record_id' in df_records.columns:
                df_records = df_records.drop_duplicates(subset=['record_id'])
                
            # Map student IDs to actual DB user IDs (creating dummy students if needed)
            student_mapping = {}
            for _, row in df_records.iterrows():
                student_username = str(row.get('student_name', f"student_{row.get('student_id')}"))
                if student_username not in student_mapping:
                    user = User.query.filter_by(username=student_username).first()
                    if not user:
                        user = User(
                            username=student_username,
                            password_hash=generate_password_hash('password123'),
                            role='student',
                            department=str(row.get('department', '')),
                            year_of_study=int(row.get('year_of_study', 1)) if pd.notna(row.get('year_of_study')) else None
                        )
                        db.session.add(user)
                        db.session.commit()
                    student_mapping[student_username] = user.id

            db.session.commit()
            
            # Now insert records
            for _, row in df_records.iterrows():
                # ensure book exists
                book_id_val = str(row.get('book_id', ''))
                book = Book.query.filter_by(book_id=book_id_val).first()
                if not book:
                    # Create a dummy book if it's in records but not in Books db
                    book = Book(
                        book_id=book_id_val,
                        title=str(row.get('book_title', 'Unknown Title')),
                        total_copies=1,
                        available_copies=0
                    )
                    db.session.add(book)
                    db.session.commit()
                
                b_date = row.get('borrow_date')
                r_date = row.get('return_date')
                
                bdt = pd.to_datetime(b_date).to_pydatetime() if pd.notna(b_date) else datetime.utcnow()
                
                br = BorrowRecord(
                    record_id=str(row.get('record_id', '')),
                    student_id=student_mapping[str(row.get('student_name', f"student_{row.get('student_id')}"))],
                    book_id=book.id,
                    borrow_date=bdt,
                    due_date=bdt + timedelta(days=10),
                    return_date=pd.to_datetime(r_date).to_pydatetime() if pd.notna(r_date) else None
                )
                db.session.add(br)
            db.session.commit()
            print(f"Loaded {df_records.shape[0]} borrow records.")
            
        print("Data initialization complete.")

if __name__ == '__main__':
    load_data()
