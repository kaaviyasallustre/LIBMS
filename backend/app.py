from flask import Flask, jsonify
from extensions import db
from config import Config
from flask_cors import CORS

def create_app(config_class=Config):
    app = Flask(__name__)
    app.config.from_object(config_class)
    
    db.init_app(app)
    CORS(app, supports_credentials=True, expose_headers="*", allow_headers="*")
    
    @app.route('/')
    def index():
        return jsonify({'message': 'Smart Library Backend is running successfully.'})
        
    @app.route('/health')
    def health_check():
        return jsonify({'status': 'ok', 'message': 'Backend is healthy.'})
        
    from routes.auth_routes import auth_bp
    from routes.book_routes import book_bp
    from routes.borrow_routes import borrow_bp
    from routes.analytics_routes import analytics_bp
    from routes.assistant_routes import assistant_bp
    
    app.register_blueprint(auth_bp, url_prefix='/api/auth')
    app.register_blueprint(book_bp, url_prefix='/api/books')
    app.register_blueprint(borrow_bp, url_prefix='/api/borrows')
    app.register_blueprint(analytics_bp, url_prefix='/api/analytics')
    app.register_blueprint(assistant_bp, url_prefix='/api/assistant')
    
    with app.app_context():
        # import models to ensure they are known to SQLAlchemy before create_all
        import models
        db.create_all()
        
    return app

if __name__ == '__main__':
    app = create_app()
    app.run(debug=True, port=5000)
