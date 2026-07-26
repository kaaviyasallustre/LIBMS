from flask import Blueprint, request, jsonify
from extensions import db
from models import User, Log
from werkzeug.security import generate_password_hash, check_password_hash

auth_bp = Blueprint('auth', __name__)

@auth_bp.route('/login', methods=['POST'])
def login():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')

    user = User.query.filter_by(username=username).first()
    if user and check_password_hash(user.password_hash, password):
        log = Log(action="User login", user_id=user.id, details=f"User {username} logged in")
        db.session.add(log)
        db.session.commit()
        return jsonify({
            'message': 'Login successful',
            'user': {
                'id': user.id,
                'username': user.username,
                'role': user.role,
                'department': user.department
            }
        }), 200
    
    return jsonify({'error': 'Invalid credentials'}), 401

@auth_bp.route('/register', methods=['POST'])
def register():
    data = request.get_json()
    username = data.get('username')
    password = data.get('password')
    role = data.get('role', 'student')
    department = data.get('department', '')
    year_of_study = data.get('year_of_study', 1)

    if User.query.filter_by(username=username).first():
        return jsonify({'error': 'Username already exists'}), 400

    new_user = User(
        username=username,
        password_hash=generate_password_hash(password),
        role=role,
        department=department,
        year_of_study=year_of_study
    )
    db.session.add(new_user)
    db.session.commit()
    
    log = Log(action="User registered", user_id=new_user.id, details=f"User {username} created account")
    db.session.add(log)
    db.session.commit()

    return jsonify({'message': 'Registration successful'}), 201

@auth_bp.route('/students', methods=['GET'])
def get_students():
    students = User.query.filter_by(role='student').all()
    return jsonify([{
        'id': s.id,
        'username': s.username,
        'department': s.department,
        'year_of_study': s.year_of_study
    } for s in students]), 200
