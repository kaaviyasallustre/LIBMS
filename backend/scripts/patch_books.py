import os
import sys
import pandas as pd

sys.path.append(os.path.abspath(os.path.join(os.path.dirname(__file__), '..')))
from app import create_app
from extensions import db
from models import Book

app = create_app()
with app.app_context():
    df = pd.read_excel('../datasets/books_availability_dataset.xlsx')
    df.columns = [c.lower().strip() for c in df.columns]
    
    for _, row in df.iterrows():
        book_id_str = str(row.get('book_id', ''))
        b = Book.query.filter_by(book_id=book_id_str).first()
        if b:
            ct = row.get('copies_total')
            ac = row.get('copies_available')
            if pd.notna(ct):
                b.total_copies = int(ct)
            if pd.notna(ac):
                b.available_copies = int(ac) # Database cached logic 
    db.session.commit()
    print("Database total and available copies completely patched from Excel headers!")
