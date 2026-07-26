from flask import Blueprint, request, jsonify
from services.ai_assistant import ai_assistant

assistant_bp = Blueprint('assistant', __name__)

@assistant_bp.route('/chat', methods=['POST'])
def chat():
    data = request.get_json()
    query = data.get('query', '')
    
    if not query:
        return jsonify({'error': 'Query is required'}), 400
        
    response = ai_assistant.get_response(query)
    return jsonify(response), 200
