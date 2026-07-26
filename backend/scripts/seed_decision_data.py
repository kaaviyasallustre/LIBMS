import os
import sys
from datetime import datetime, timedelta
sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import create_app
from extensions import db
from models import Log, Book, BorrowRecord, User
import uuid

app = create_app()
with app.app_context():
    b1 = Book.query.first()
    if b1:
        query_word = b1.title.split()[0].lower() if b1.title else "ai"
        for _ in range(6):
            db.session.add(Log(action="Book Search", details=f"q={query_word}, cat=, auth=", timestamp=datetime.utcnow() - timedelta(hours=1)))
        
        student = User.query.filter_by(role='student').first()
        if student:
            for _ in range(3):
                rec = BorrowRecord(
                    record_id=str(uuid.uuid4())[:8],
                    student_id=student.id,
                    book_id=b1.id,
                    borrow_date=datetime.utcnow() - timedelta(days=20),
                    due_date=datetime.utcnow() - timedelta(days=10),
                    return_date=datetime.utcnow() - timedelta(days=5)
                )
                db.session.add(rec)
                
            b1.total_copies = 1
            b1.available_copies = 0
            # Ensure it is currently out of stock with an active borrow
            if not BorrowRecord.query.filter_by(book_id=b1.id, return_date=None).first():
                active = BorrowRecord(
                    record_id=str(uuid.uuid4())[:8],
                    student_id=student.id,
                    book_id=b1.id,
                    borrow_date=datetime.utcnow() - timedelta(days=2),
                    due_date=datetime.utcnow() + timedelta(days=8)
                )
                db.session.add(active)
            
    db.session.commit()
    print("Seeded decision support analytical data.")
