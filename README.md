# AWS-Based Smart Library Analytics and Recommendation System

## Overview
This is a modern, cloud-enabled web application designed to demonstrate Data Engineering, Machine Learning, Cloud Security, and Generative AI within a Smart Library context. The system provides zero-cost local capabilities with optional AWS S3 integrations, making it ideal for college mini-projects.

## Project Structure
- `backend/`: Flask API, SQLite DB, Local ML Recommender, and AI Assistant.
- `frontend/`: React + Vite application (Admin & Student Dashboards).
- `datasets/`: Initial base data used to seed the SQLite DB.
- `docs/`: Additional documentation.

## Running the Project Locally (Zero Cost)
### 1. Backend Setup
```bash
cd backend
python -m venv venv
.\venv\Scripts\activate
pip install -r requirements.txt # (or install flask flask-sqlalchemy flask-cors pandas openpyxl scikit-learn python-dotenv boto3 werkzeug)
python scripts/data_loader.py
python app.py
```

### 2. Frontend Setup
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.
Login as `admin / admin123` or `student1 / student123`.

## Module Explaination
1. **Data Engineering**: Dynamic ingestion of base Excel datasets (`books_availability_dataset.xlsx`, `student_library_borrow_records_dataset.xlsx`) into an automated SQLite schema. Fines and overdue days are computed dynamically based on the system date rather than relying on stale spreadsheet data. Online borrows are restricted; Students can only monitor real-time availability while Librarians/Admins handle physical issuance and returns through the dashboard.
2. **Machine Learning**: Local recommender system using Scikit-Learn TF-IDF vectorization and cosine similarity to map books intuitively based on categories, titles, authors, and descriptions.
3. **Gen AI Assistant**: Zero-cost, local Natural Language chat assistant capable of extrapolating keywords from user prompts to query the knowledge base and recommend contextual resources.
4. **Cloud Security**: Secure JWT/Session architecture (simulated auth) with password hashing. Audit trails via internal Logs table. Optional secure file export to AWS S3 using `boto3` environment variable pipelines.

> Note: The system enforces a fixed 10-day borrowing period for all books.

## AWS Integration
- **Data Engineering** → reports dynamically exported and stored securely in S3 buckets.
- **Machine Learning** → analytical outputs and heuristics can be stored directly mapping to S3 payloads.
- **Cloud Security** → zero hardcoding; credentials securely resolved via deployment environment variables.
- Endpoint `/api/analytics/upload-report` handles the rapid extraction, compilation, secure transport, and subsequent destruction of volatile JSON aggregate payloads.

## Optional AWS S3 Legacy Export
To enable bulk S3 upload of CSV analytics reports:
1. Export the following environment variables:
   - `AWS_ACCESS_KEY_ID`
   - `AWS_SECRET_ACCESS_KEY`
   - `AWS_S3_BUCKET`
2. Navigate to Admin Dashboard -> Export & S3 Upload. The file will securely pipe to your AWS Bucket.

## Viva Points & Defense
- **Why Flask + SQLite + React?** Chosen for extreme portability, explicit API routing, and component reusability without complex infrastructure overhead.
- **How is ML utilized?** We use NLP text-vectorization to determine how closely related a requested topic is to descriptions in our library database, producing highly accurate rule-based/fuzzy matched suggestions securely on our own hardware.
- **How is "Dynamic calculation" achieved?** At the application layer, whenever a user queries borrow records, Python performs real-time delta calculations between `due_date` and `current_datetime.utcnow()`, multiplying the delta by a static per-day fine securely rather than caching stale numbers in a database.
- **How are Cloud Costs Monitored?** We minimize external API reliance by internalizing the Gen AI and Recommendation engine logic. AWS is solely leveraged on a push-basis (S3 object persistence) ensuring it fits securely within the free tier footprint.
