# FAIndIt-AI
### Intelligent Software Defect Prediction System Using Generative AI

![Java](https://img.shields.io/badge/Java-17-orange)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-3.1-green)
![React](https://img.shields.io/badge/React-19-blue)
![FastAPI](https://img.shields.io/badge/FastAPI-Python-teal)
![Machine Learning](https://img.shields.io/badge/Machine-Learning-red)
![License](https://img.shields.io/badge/License-MIT-yellow)

---

## Overview

FAIndIt-AI is an intelligent software defect prediction platform designed to assist software developers and quality assurance engineers in identifying potential defects before software deployment.

The system combines **Machine Learning**, **Static Code Analysis**, and **Generative AI** to analyse source code, extract software metrics, predict defect-prone modules, and provide AI-generated recommendations for improving software quality.

This project was developed as a **Higher National Diploma (HND) Final Year Project** in Computer Science.

---

## Key Features

- User Authentication (JWT)
- Software Project Upload
- Automatic Source Code Metric Extraction
- AI-Based Software Defect Prediction
- Machine Learning Prediction Engine
- Generative AI Recommendations
- Interactive Dashboard
- Dataset Management
- PDF Report Generation
- RESTful API Integration
- Cross-platform Web Application

---

## System Architecture

```
                    +----------------------+
                    |     React Frontend   |
                    +----------+-----------+
                               |
                               |
                    REST API (HTTP/JSON)
                               |
                               ▼
                 +---------------------------+
                 | Spring Boot Backend API   |
                 +-------------+-------------+
                               |
               -------------------------------
               |                             |
               ▼                             ▼
        Authentication              FastAPI AI Engine
               |                             |
               |                      Machine Learning
               |                             |
               ▼                             ▼
          H2 / MySQL                  Defect Prediction
                                      AI Recommendations
```

---

## Technology Stack

### Frontend

- React
- Vite
- Tailwind CSS
- Axios

### Backend

- Spring Boot
- Spring Security
- Spring Data JPA
- JWT Authentication
- Maven

### AI Engine

- Python
- FastAPI
- Scikit-learn
- Pandas
- NumPy
- Joblib

### Database

- H2 Database (Development)
- MySQL (Production)

### Machine Learning

- Random Forest Classifier
- Principal Component Analysis (PCA)
- Bayesian Network
- Software Metric Analysis

---

## Project Structure

```
FAIndIt-AI
│
├── backend/
│     ├── src/
│     ├── pom.xml
│     └── ...
│
├── frontend/
│     ├── src/
│     ├── public/
│     └── package.json
│
├── ai-engine/
│     ├── main.py
│     ├── ml_pipeline.py
│     ├── requirements.txt
│     └── ...
│
├── docs/
│     ├── screenshots/
│     ├── architecture.png
│     └── api.md
│
├── README.md
├── LICENSE
└── .gitignore
```

---

# Installation

## Prerequisites

- Java 17+
- Python 3.11+
- Node.js 20+
- Maven
- Git

---

## Clone Repository

```bash
git clone https://github.com/mautin05/FAIndIt-AI.git

cd FAIndIt-AI
```

---

## Backend

```bash
cd backend

./mvnw spring-boot:run
```

Runs on:

```
http://localhost:8080
```

---

## AI Engine

```bash
cd ai-engine

python -m venv venv

# Windows
venv\Scripts\activate

pip install -r requirements.txt

python -m uvicorn main:app --reload --port 8000
```

Runs on:

```
http://localhost:8000
```

Swagger Documentation

```
http://localhost:8000/docs
```

---

## Frontend

```bash
cd frontend

npm install

npm run dev
```

Runs on:

```
http://localhost:5173
```

---

# API Endpoints

## Authentication

| Method | Endpoint |
|----------|---------------------------|
| POST | /api/auth/register |
| POST | /api/auth/login |

---

## Prediction

| Method | Endpoint |
|----------|-----------------------------|
| POST | /api/predict |
| POST | /api/predict/extract-metrics |
| POST | /api/predict/scan-project |

---

# Machine Learning Workflow

1. Upload Source Code
2. Extract Software Metrics
3. Pre-process Metrics
4. Feature Selection
5. Predict Software Defects
6. Generate AI Recommendations
7. Display Results
8. Export PDF Report

---

# Dataset

The machine learning model was trained using software engineering datasets and software metrics suitable for software defect prediction research.

Example metrics include:

- LOC (Lines of Code)
- Cyclomatic Complexity
- Halstead Metrics
- Coupling Between Objects
- Depth of Inheritance Tree
- Number of Children
- Response For Class
- Lack of Cohesion of Methods
- Weighted Methods Per Class

---

# Screenshots

## Login

![Login](docs/screenshots/login.png)

---

## Dashboard

![Dashboard](docs/screenshots/dashboard.png)

---

## AI Prediction

![Prediction](docs/screenshots/prediction.png)

---

## PDF Report

![Report](docs/screenshots/report.png)

---

## Register

![Register](docs/screenshots/register.png)

---
# Future Enhancements

- GitHub Repository Analysis
- SonarQube Integration
- Docker Deployment
- Cloud AI Models
- CI/CD Pipeline
- Multi-language Support
- VS Code Extension
- Real-time Collaboration
- AI Chat Assistant for Developers

---

# Development Status

| Module | Status |
|---------|--------|
| Authentication | Complete |
| Dashboard | Complete |
| Dataset Upload | Complete |
| Defect Prediction | Complete |
| AI Engine | Complete |
| PDF Report | Complete |
| Documentation | In Progress |

---

# Author

**Oladunni Olasupo**

Higher National Diploma (HND)

Department of Computer Science

2026

---

# Supervisor

*(MRS Alonge)*

---

# License

This project is licensed under the MIT License.

See the LICENSE file for details.

---

# Acknowledgements

Special appreciation to:

- My project supervisor
- Department of Computer Science
- OpenAI
- Spring Boot Community
- FastAPI Community
- React Community
- Python Software Foundation

---

## Repository

https://github.com/mautin05/FAIndIt-AI

---

**If you find this project useful, consider giving it a ⭐ on GitHub.**