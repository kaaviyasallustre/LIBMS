import os
import sys
from datetime import datetime, timedelta
import uuid

# Add app context
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import create_app
from extensions import db
from models import Book, BorrowRecord, User

def seed_out_of_stock():
    app = create_app()
    with app.app_context():
        # Get first two books
        books = Book.query.limit(2).all()
        student = User.query.filter_by(role='student').first()
        
        if not student:
            print("No student found.")
            return

        for b in books:
            # Set total copies to 1 to easily make it out of stock
            b.total_copies = 1
            db.session.commit()
            
            # Check if there's already an active borrow
            active = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).count()
            if active == 0:
                record = BorrowRecord(
                    record_id=str(uuid.uuid4())[:8],
                    student_id=student.id,
                    book_id=b.id,
                    borrow_date=datetime.utcnow(),
                    due_date=datetime.utcnow() + timedelta(days=10)
                )
                db.session.add(record)
                db.session.commit()
                print(f"Seeded active borrow for '{b.title}'. Status is now Out of Stock.")
            else:
                print(f"'{b.title}' already has active borrows.")

if __name__ == '__main__':
    seed_out_of_stock()
