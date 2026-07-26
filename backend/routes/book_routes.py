from flask import Blueprint, request, jsonify
from extensions import db
from models import Book, Log, BorrowRecord
from services.recommender import recommender

book_bp = Blueprint('book', __name__)

@book_bp.route('/', methods=['GET'])
def get_books():
    books = Book.query.all()
    results = []
    for b in books:
        active_borrows = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).count()
        avail = max(0, b.total_copies - active_borrows)
        
        next_avail = "Not available"
        if avail <= 0:
            earliest_borrow = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).order_by(BorrowRecord.due_date.asc()).first()
            if earliest_borrow and earliest_borrow.due_date:
                next_avail = earliest_borrow.due_date.strftime('%d %b %Y')

        results.append({
            'id': b.id,
            'book_id': b.book_id,
            'title': b.title,
            'author': b.author,
            'category': b.category,
            'year': b.year,
            'total_copies': b.total_copies,
            'available_copies': avail,
            'availability_status': 'Available' if avail > 0 else 'Out of Stock',
            'next_possible_available_date': next_avail,
            'rating': b.rating,
            'description': b.description
        })
    return jsonify(results), 200

@book_bp.route('/search', methods=['GET'])
def search_books():
    query = request.args.get('q', '').lower()
    category = request.args.get('category', '').lower()
    author = request.args.get('author', '').lower()

    sql_query = Book.query
    if query:
        sql_query = sql_query.filter(Book.title.ilike(f'%{query}%'))
    if category:
        sql_query = sql_query.filter(Book.category.ilike(f'%{category}%'))
    if author:
        sql_query = sql_query.filter(Book.author.ilike(f'%{author}%'))

    books = sql_query.all()
    # Log search action
    if query or category or author:
        log = Log(action="Book Search", details=f"q={query}, cat={category}, auth={author}")
        db.session.add(log)
        db.session.commit()

    results = []
    for b in books:
        active_borrows = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).count()
        avail = max(0, b.total_copies - active_borrows)
        
        next_avail = "Not available"
        if avail <= 0:
            earliest_borrow = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).order_by(BorrowRecord.due_date.asc()).first()
            if earliest_borrow and earliest_borrow.due_date:
                next_avail = earliest_borrow.due_date.strftime('%d %b %Y')

        results.append({
            'id': b.id,
            'title': b.title,
            'author': b.author,
            'category': b.category,
            'total_copies': b.total_copies,
            'available_copies': avail,
            'availability_status': 'Available' if avail > 0 else 'Out of Stock',
            'next_possible_available_date': next_avail,
            'rating': b.rating
        })

    return jsonify(results), 200

@book_bp.route('/', methods=['POST'])
def add_book():
    data = request.get_json()
    print(f"DEBUG: Add Book request received. Payload: {data}")
    
    if not data or not data.get('title'):
        print("DEBUG: Add Book validation failed. Missing required Title.")
        return jsonify({'error': 'title is strictly required.'}), 400
        
    try:
        last_book = Book.query.order_by(Book.id.desc()).first()
        new_num = 1
        
        if last_book and last_book.book_id:
            digits = ''.join(filter(str.isdigit, last_book.book_id))
            if digits:
                new_num = int(digits[-4:]) + 1
            else:
                new_num = last_book.id + 1
                
        generated_id = f"BK{new_num:04d}"
        while Book.query.filter_by(book_id=generated_id).first():
            new_num += 1
            generated_id = f"BK{new_num:04d}"

        total_qty = int(data.get('total_copies', 1))
        new_book = Book(
            book_id=generated_id,
            title=data.get('title'),
            author=data.get('author', ''),
            category=data.get('category', ''),
            publisher=data.get('publisher', ''),
            year=data.get('year'),
            total_copies=total_qty,
            available_copies=total_qty,
            rating=float(data.get('rating', 0.0) or 0.0),
            description=data.get('description', '')
        )
        db.session.add(new_book)
        db.session.commit()
        print(f"DEBUG: Active Insertion Success! New Book ID registered under database slot: {new_book.id}")
        return jsonify({'message': 'Book added successfully', 'id': new_book.id}), 201
        
    except Exception as e:
        db.session.rollback()
        print(f"DEBUG: Catastrophic Database Insert Exception: {str(e)}")
        return jsonify({'error': f"Failed to successfully add abstract book payload bounds: {str(e)}"}), 500

@book_bp.route('/<int:id>', methods=['DELETE'])
def delete_book(id):
    book = Book.query.get(id)
    if not book:
        return jsonify({'error': 'Book not found'}), 404
    db.session.delete(book)
    db.session.commit()
    return jsonify({'message': 'Book deleted successfully'}), 200

@book_bp.route('/<int:book_id>/recommendations', methods=['GET'])
def get_recommendations(book_id):
    limit = int(request.args.get('limit', 5))
    recommendations = recommender.get_recommendations(book_id, limit)
    return jsonify(recommendations), 200

@book_bp.route('/popular', methods=['GET'])
def get_popular():
    limit = int(request.args.get('limit', 5))
    popular = recommender.get_popular_books(limit)
    return jsonify(popular), 200
