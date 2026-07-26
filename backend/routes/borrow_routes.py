from flask import Blueprint, request, jsonify
from extensions import db
from models import BorrowRecord, Book, User, Log
from datetime import datetime, timedelta
import uuid

borrow_bp = Blueprint('borrow', __name__)

def calculate_dynamic_status(due_date, return_date):
    current_date = datetime.utcnow()
    # Treat datetime as date for logic
    if return_date is None:
        if current_date.date() <= due_date.date():
            status = 'Borrowed'
            overdue_days = 0
        else:
            status = 'Overdue'
            overdue_days = (current_date.date() - due_date.date()).days
    else:
        if return_date.date() <= due_date.date():
            status = 'Returned On Time'
            overdue_days = 0
        else:
            status = 'Returned Late'
            overdue_days = (return_date.date() - due_date.date()).days
            
    # fixed fine per day
    fine_per_day = 5
    fine_amount = overdue_days * fine_per_day if overdue_days > 0 else 0
    
    return status, overdue_days, fine_amount

@borrow_bp.route('/', methods=['GET'])
def get_borrows():
    records = BorrowRecord.query.order_by(BorrowRecord.borrow_date.desc()).all()
    results = []
    for r in records:
        student = User.query.get(r.student_id)
        book = Book.query.get(r.book_id)
        
        status, overdue_days, fine_amount = calculate_dynamic_status(r.due_date, r.return_date)
        
        results.append({
            'id': r.id,
            'record_id': r.record_id,
            'student_name': student.username if student else 'Unknown',
            'department': student.department if student else '',
            'book_title': book.title if book else 'Unknown',
            'borrow_date': r.borrow_date.strftime('%Y-%m-%d') if r.borrow_date else None,
            'due_date': r.due_date.strftime('%Y-%m-%d') if r.due_date else None,
            'return_date': r.return_date.strftime('%Y-%m-%d') if r.return_date else None,
            'status': status,
            'overdue_days': overdue_days,
            'fine_amount': fine_amount
        })
    return jsonify(results), 200

@borrow_bp.route('/student/<int:student_id>', methods=['GET'])
def get_student_borrows(student_id):
    records = BorrowRecord.query.filter_by(student_id=student_id).order_by(BorrowRecord.borrow_date.desc()).all()
    results = []
    for r in records:
        book = Book.query.get(r.book_id)
        status, overdue_days, fine_amount = calculate_dynamic_status(r.due_date, r.return_date)
        
        results.append({
            'id': r.id,
            'record_id': r.record_id,
            'book_title': book.title if book else 'Unknown',
            'borrow_date': r.borrow_date.strftime('%Y-%m-%d') if r.borrow_date else None,
            'due_date': r.due_date.strftime('%Y-%m-%d') if r.due_date else None,
            'return_date': r.return_date.strftime('%Y-%m-%d') if r.return_date else None,
            'status': status,
            'overdue_days': overdue_days,
            'fine_amount': fine_amount
        })
    return jsonify(results), 200

@borrow_bp.route('/', methods=['POST'])
def borrow_book():
    role = request.headers.get('X-User-Role', type=str)
    if not role or role.strip().lower() != 'admin':
        return jsonify({'error': f'Unauthorized access. Only admin can issue book. (Received: {role})'}), 403
        
    data = request.get_json()
    student_id = data.get('student_id')
    book_id = data.get('book_id')

    book = Book.query.get(book_id)
    if not book:
        return jsonify({'error': 'Book not found'}), 404

    active_borrows = BorrowRecord.query.filter_by(book_id=book.id, return_date=None).count()
    computed_avail = max(0, book.total_copies - active_borrows)

    if computed_avail <= 0:
        return jsonify({'error': f'Book not available. Debug: book_id={book.id}, total_copies={book.total_copies}, active_borrows={active_borrows}, computed_avail={computed_avail}'}), 400

    new_record = BorrowRecord(
        record_id=str(uuid.uuid4())[:8],
        student_id=student_id,
        book_id=book_id,
        borrow_date=datetime.utcnow(),
        due_date=datetime.utcnow() + timedelta(days=10)
    )
    
    book.available_copies -= 1
    db.session.add(new_record)
    
    log = Log(action="Issue Book", user_id=student_id, details=f"Admin issued book {book_id} to student {student_id}")
    db.session.add(log)
    
    db.session.commit()
    return jsonify({'message': 'Book issued successfully'}), 201

@borrow_bp.route('/<int:record_id>/return', methods=['POST'])
def return_book(record_id):
    print(f"DEBUG: Received POST /api/borrows/{record_id}/return")
    role = request.headers.get('X-User-Role', type=str)
    print(f"DEBUG: Return processing role lookup: {role}")
    
    if not role or role.strip().lower() != 'admin':
        print(f"DEBUG: Return Rejected (Unauthorized): {role}")
        return jsonify({'error': f'Unauthorized access. Only admin can process returns. (Received: {role})'}), 403
        
    try:
        record = BorrowRecord.query.get(record_id)
        if not record:
            print("DEBUG: BorrowRecord missing entirely")
            return jsonify({'error': 'Invalid record mapping. Record not found.'}), 404
            
        if record.return_date:
            print("DEBUG: Book is already flagged as returned.")
            return jsonify({'error': 'Book already returned.'}), 400

        record.return_date = datetime.utcnow()
        
        book = Book.query.get(record.book_id)
        if book:
            book.available_copies += 1
            print(f"DEBUG: Successfully incremented book_id:{book.id} -> {book.available_copies} available limits")
            
        status, overdue, fine = calculate_dynamic_status(record.due_date, record.return_date)
            
        log = Log(action="Return Book", user_id=record.student_id, details=f"Admin processed return for book {record.book_id}, Status: {status}")
        db.session.add(log)
        
        db.session.commit()
        print(f"DEBUG: Successfully saved the returned transaction to SQLite. Status: {status}, Fine: {fine}")
        return jsonify({
            'message': f'Book returned explicitly. Status: {status}. Fine: ${fine}',
            'fine_amount': fine,
            'status': status
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f"DEBUG: Critical DB failure during Return processing -> {str(e)}")
        return jsonify({'error': f'Failed internal SQL hook: {str(e)}'}), 500
