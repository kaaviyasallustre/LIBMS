import os
import sys
from datetime import timedelta

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import create_app
from extensions import db
from models import BorrowRecord

app = create_app()
with app.app_context():
    records = BorrowRecord.query.all()
    patched = 0
    for r in records:
        if r.borrow_date:
            ideal_due = r.borrow_date + timedelta(days=10)
            if r.due_date != ideal_due:
                r.due_date = ideal_due
                patched += 1
    db.session.commit()
    print(f"Patched {patched} existing borrow records to firmly follow the 10-day constraint.")
