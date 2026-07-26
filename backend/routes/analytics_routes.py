from flask import Blueprint, jsonify, request
from extensions import db
from models import BorrowRecord, Book, User, Log
from routes.borrow_routes import calculate_dynamic_status
from utils.aws_utils import upload_to_s3
import os
import pandas as pd
import json

analytics_bp = Blueprint('analytics', __name__)

@analytics_bp.route('/dashboard', methods=['GET'])
def get_dashboard_stats():
    total_books = Book.query.count()
    total_users = User.query.filter_by(role='student').count()
    
    records = BorrowRecord.query.all()
    total_borrowed = 0
    currently_overdue = 0
    returned_on_time = 0
    returned_late = 0
    
    for r in records:
        status, _, _ = calculate_dynamic_status(r.due_date, r.return_date)
        if status == 'Borrowed':
            total_borrowed += 1
        elif status == 'Overdue':
            currently_overdue += 1
            total_borrowed += 1
        elif status == 'Returned On Time':
            returned_on_time += 1
        elif status == 'Returned Late':
            returned_late += 1
            
    return jsonify({
        'total_books': total_books,
        'active_users': total_users,
        'currently_borrowed': total_borrowed,
        'currently_overdue': currently_overdue,
        'returned_on_time': returned_on_time,
        'returned_late': returned_late
    }), 200

@analytics_bp.route('/logs', methods=['GET'])
def get_logs():
    logs = Log.query.order_by(Log.timestamp.desc()).limit(50).all()
    results = []
    for l in logs:
        user = User.query.get(l.user_id) if l.user_id else None
        results.append({
            'id': l.id,
            'action': l.action,
            'user': user.username if user else 'System',
            'details': l.details,
            'timestamp': l.timestamp.strftime('%Y-%m-%d %H:%M:%S')
        })
    return jsonify(results), 200

@analytics_bp.route('/export', methods=['POST'])
def export_report():
    data = request.get_json() or {}
    upload_s3 = data.get('upload_to_s3', False)
    
    records = BorrowRecord.query.all()
    report_data = []
    
    for r in records:
        student = User.query.get(r.student_id)
        book = Book.query.get(r.book_id)
        status, overdue_days, fine_amount = calculate_dynamic_status(r.due_date, r.return_date)
        
        report_data.append({
            'Record ID': r.record_id,
            'Student Name': student.username if student else 'Unknown',
            'Book Title': book.title if book else 'Unknown',
            'Borrow Date': r.borrow_date.strftime('%Y-%m-%d') if r.borrow_date else '',
            'Due Date': r.due_date.strftime('%Y-%m-%d') if r.due_date else '',
            'Return Date': r.return_date.strftime('%Y-%m-%d') if r.return_date else '',
            'Status': status,
            'Overdue Days': overdue_days,
            'Fine Amount': fine_amount
        })
        
    df = pd.DataFrame(report_data)
    
    export_dir = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', 'exported_reports'))
    os.makedirs(export_dir, exist_ok=True)
    
    file_name = f"library_report_{pd.Timestamp.now().strftime('%Y%m%d%H%M%S')}.csv"
    file_path = os.path.join(export_dir, file_name)
    df.to_csv(file_path, index=False)
    
    result = {'message': 'Report exported locally.', 'file': file_path}
    
    if upload_s3:
        success, msg_or_url = upload_to_s3(file_path, file_name)
        if success:
            result['s3_url'] = msg_or_url
            result['message'] += ' Successfully uploaded to S3.'
        else:
            result['s3_error'] = msg_or_url
            
    return jsonify(result), 200

@analytics_bp.route('/decision-support', methods=['GET'])
def get_decision_support():
    books = Book.query.all()
    search_logs = Log.query.filter_by(action="Book Search").all()
    
    search_counts = {b.id: 0 for b in books}
    for log in search_logs:
        details = log.details.lower()
        q = ""
        cat = ""
        for part in details.split(', '):
            if part.startswith('q='): q = part[2:]
            if part.startswith('cat='): cat = part[4:]
            
        for b in books:
            match = False
            if q and q in (b.title or '').lower(): match = True
            if cat and cat in (b.category or '').lower(): match = True
            if match:
                search_counts[b.id] += 1
                
    insights = {
        'needs_extra_copies': [],
        'low_demand': [],
        'frequently_searched_unavailable': []
    }
    
    for b in books:
        borrow_count = BorrowRecord.query.filter_by(book_id=b.id).count()
        active_borrows = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).count()
        available_copies = max(0, b.total_copies - active_borrows)
        sc = search_counts[b.id]
        
        next_avail = None
        if available_copies <= 0:
            earliest = BorrowRecord.query.filter_by(book_id=b.id, return_date=None).order_by(BorrowRecord.due_date.asc()).first()
            if earliest and earliest.due_date:
                next_avail = earliest.due_date.strftime('%d %b %Y')
                
        book_info = {
            'id': b.id,
            'title': b.title,
            'category': b.category,
            'total_copies': b.total_copies,
            'available_copies': available_copies,
            'borrow_count': borrow_count,
            'search_count': sc,
            'next_available_date': next_avail
        }
        
        if (borrow_count >= 3 or sc >= 5) and available_copies <= 1:
            insights['needs_extra_copies'].append(book_info)
            
        elif borrow_count == 0 and sc <= 1:
            insights['low_demand'].append(book_info)
            
        if sc >= 3 and available_copies == 0:
            insights['frequently_searched_unavailable'].append(book_info)
            
    insights['needs_extra_copies'].sort(key=lambda x: (x['borrow_count'] + x['search_count']), reverse=True)
    insights['low_demand'].sort(key=lambda x: x['title'])
    insights['frequently_searched_unavailable'].sort(key=lambda x: x['search_count'], reverse=True)
    
    return jsonify(insights), 200

@analytics_bp.route('/upload-test', methods=['POST', 'GET'])
def upload_test():
    """ Verifies the S3 bucket connectivity structure. """
    test_file_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'test.txt'))
    
    try:
        with open(test_file_path, 'w') as f:
            f.write("S3 Test Connection Verification File")
            
        success, msg = upload_to_s3(test_file_path, "test.txt")
    finally:
        if os.path.exists(test_file_path):
            os.remove(test_file_path)
            
    if success:
        return jsonify({'status': 'success', 'url': msg}), 200
    else:
        return jsonify({'status': 'error', 'message': msg}), 500

@analytics_bp.route('/upload-report', methods=['GET'])
def upload_analytics_report():
    print("DEBUG: Endpoint /api/analytics/upload-report hit.")
    try:
        total_books = Book.query.count()
        total_students = User.query.filter_by(role='student').count()
        total_borrows = BorrowRecord.query.count()
        active_borrows = BorrowRecord.query.filter_by(return_date=None).count()
        
        overdue_books = 0
        active_records = BorrowRecord.query.filter_by(return_date=None).all()
        for r in active_records:
            status, _, _ = calculate_dynamic_status(r.due_date, r.return_date)
            if status == 'Overdue':
                overdue_books += 1
                
        report_data = {
            "total_books": total_books,
            "total_students": total_students,
            "total_borrows": total_borrows,
            "active_borrows": active_borrows,
            "overdue_books": overdue_books
        }
        
        report_path = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', 'analytics_report.json'))
        print(f"DEBUG: Saving report to {report_path}")
        with open(report_path, 'w') as f:
            json.dump(report_data, f, indent=4)
            
        print("DEBUG: Commencing upload_to_s3 for reports/analytics_report.json")
        success, msg = upload_to_s3(report_path, "reports/analytics_report.json")
        
        if success:
            print(f"DEBUG: S3 Upload Success! URL: {msg}")
        else:
            print(f"DEBUG: S3 Upload Failed: {msg}")
            
    except Exception as e:
        print(f"DEBUG: Exception occurred during upload: {str(e)}")
        success = False
        msg = str(e)
    finally:
        if 'report_path' in locals() and os.path.exists(report_path):
            os.remove(report_path)
            
    if success:
        return jsonify({"status": "success", "url": msg}), 200
    else:
        return jsonify({"status": "error", "message": msg}), 500
