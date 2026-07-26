# Deep Dive Documentation

## Abstract
The "AWS-Based Smart Library Analytics and Recommendation System" attempts to solve the archaic problems found in legacy library management platforms—specifically static data, lack of intuitive resource discovery, and poor tracking mechanisms. This project unifies advanced data engineering methodologies, localized machine learning pipelines, and cloud-conscious scalability to reinvent the academic library portal.

## Problem Statement
Traditional libraries rely on manual updates to track fines, statuses, and overdue constraints. They offer static search bars that fail if students do not know exactly what they are looking for. Furthermore, implementing modern AI functionality typically costs significant capital via external API tokens.

## Objectives
1. Eliminate manual dataset manipulation by introducing a dynamic chronological algorithm calculating fines and statuses in real-time. The system enforces a fixed 10-day borrowing period for all books.
2. Develop an intuitive React SPA where Students can browse availability, view history, and use AI, while Administrators manage physical book issuances and returns.
3. Enable zero-cost natural language discovery by designing a localized AI assistant tailored to the academic compendium.
4. Establish an export pipeline for admin reporting with optional AWS S3 cloud offloading.

## System Architecture
- **Data Layer:** SQLite Database
- **Processing Layer:** Python Flask (Controllers), Pandas (ETL loaders), Scikit-Learn (TF-IDF NLP Recommender).
- **Presentation Layer:** React.js via Vite, Vanilla CSS Variables Scheme, Chart.js for data visualization.
- **Deployment & Cloud:** Localhost runtime with explicit capability for containerization and AWS IAM/S3 Role-based storage.

## Future Scope
- **Amazon Bedrock / OpenAI Integration:** Evolve the AI Assistant into an LLM utilizing external foundational models once a budget is secured.
- **RFID Sub-system Simulation:** Incorporate simulated hardware endpoints bridging physical check-ins with digital states.
- **Mobile Application:** Expand the REST APIs into a React Native frontend for mobile users.
