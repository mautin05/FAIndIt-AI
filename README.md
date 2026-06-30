# FAIndIt AI — Enterprise Software Defect Prediction System

An intelligent, microservices-based platform that predicts software defects using PCA dimensionality reduction and a Gaussian Naive Bayes (Bayesian Network) model. Built with a Python AI engine, a Java Spring Boot API gateway, and a React/TailwindCSS dashboard.

> **New in v3.0:** Full **Project Scanner** — upload any real project as a `.zip` (Java, C++, React, Python, Go, Kotlin, Swift, C#, and 20+ more) and get a complete per-file defect analysis report with risk levels, cyclomatic complexity breakdowns, and actionable issue descriptions.

---

## Project Structure

```
FAIndIt-AI/
├── ai-engine/                        # Python FastAPI — ML prediction microservice
│   ├── main.py                       # FastAPI app & all endpoints (v3.0)
│   ├── ml_pipeline.py                # PCA + Bayesian model pipeline class
│   ├── train_dummy.py                # Script to bootstrap a model from synthetic data
│   ├── requirements.txt              # Python dependencies (includes lizard, radon)
│   └── models/                       # Generated at runtime (contains .pkl files)
│
├── backend/                          # Java Spring Boot — API gateway & auth
│   ├── src/main/java/com/faindit/backend/
│   │   ├── BackendApplication.java
│   │   ├── config/                   # SecurityConfig, WebConfig, JWT Filter
│   │   ├── controller/               # AuthController, PredictionController,
│   │   │                             #   DatasetController, ReportController
│   │   ├── dto/                      # AuthRequest/Response, PredictionRequest/ResponseDto
│   │   ├── model/                    # User, Dataset (JPA Entities)
│   │   ├── repository/               # UserRepository, DatasetRepository
│   │   └── service/                  # AuthService, JwtService, AiEngineService
│   ├── src/main/resources/
│   │   └── application.properties    # DB, JWT, AI engine URL config
│   └── pom.xml
│
├── frontend/                         # React + Vite + TailwindCSS
│   ├── src/
│   │   ├── pages/                    # Login.jsx, Dashboard.jsx,
│   │   │                             #   Prediction.jsx, Datasets.jsx,
│   │   │                             #   ProjectScan.jsx  ← NEW
│   │   ├── components/               # Sidebar.jsx, TopHeader.jsx
│   │   ├── utils/api.js              # Axios client (baseURL: localhost:8080/api)
│   │   ├── App.jsx                   # Router + PrivateRoute guard
│   │   └── index.css                 # TailwindCSS imports + custom utilities
│   └── package.json
│
├── venv/                             # Python virtual environment (for ai-engine)
├── setup_ai.bat                      # One-shot AI engine setup script (Windows)
└── README.md
```

---

## Prerequisites

| Tool | Version | Purpose |
|---|---|---|
| Python | 3.9+ | AI Engine |
| Java JDK | 17 | Spring Boot Backend |
| Node.js | 18+ | React Frontend |
| WampServer / MySQL | 8.x | Database for Backend |

> **MySQL note:** This project was built and tested using **WampServer** (`C:\wamp64`).  
> The MySQL service name is `wampmysqld64`. The database `faindit_db` already exists.  
> If you are using a different MySQL installation, just ensure a database named `faindit_db` is accessible at `localhost:3306`.

---

## 1. AI Engine Setup (Python — Port 8000)

The `ai-engine/` folder needs `main.py`, `ml_pipeline.py`, and `train_dummy.py` to be present. If they are missing, run the setup script or create them per the architecture above.

### Option A: Use the setup batch script (Windows)
```bat
# From the FAIndIt-AI root directory:
setup_ai.bat
```

### Option B: Manual setup
```powershell
# From the FAIndIt-AI root directory
cd ai-engine

# Use the project venv (already exists in FAIndIt-AI/venv)
# Or create a new one inside ai-engine:
python -m venv venv
.\venv\Scripts\activate

# Install dependencies (includes lizard for multi-language project scanning)
pip install -r requirements.txt

# Bootstrap a trained dummy model (required before first run)
python train_dummy.py

# Start the FastAPI server
uvicorn main:app --reload --port 8000
```

**Runs on:** `http://localhost:8000`

### Key AI Engine Endpoints

| Method | URL | Description |
|---|---|---|
| GET | `/health` | Health check — confirms model is loaded |
| POST | `/predict/` | Accepts `{"metrics": [21 floats]}`, returns prediction |
| POST | `/predict-csv/` | Accepts a `.csv` or `.arff` file, returns bulk prediction counts |
| POST | `/extract-metrics/` | Accepts a source code file (`.py`, `.java`, etc.), returns 21 metrics |
| POST | `/scan-project/` | **NEW** — Accepts a `.zip` of any project, returns full per-file defect report |

---

## 2. Backend Setup (Java Spring Boot — Port 8080)

### Start MySQL first
```powershell
# Start WampServer MySQL service (run as Administrator if needed)
Start-Service wampmysqld64

# Verify it is running
Get-Service wampmysqld64
```

The database `faindit_db` already exists. Spring Boot will auto-create the tables on first run via `spring.jpa.hibernate.ddl-auto=update`.

### Configure credentials (if needed)
Open `backend/src/main/resources/application.properties`:
```properties
spring.datasource.url=jdbc:mysql://localhost:3306/faindit_db?createDatabaseIfNotExist=true&useSSL=false&serverTimezone=UTC
spring.datasource.username=root
spring.datasource.password=        # Set your MySQL root password here if required

ai.engine.url=http://localhost:8000
```

### Build and run
```powershell
cd backend
.\mvnw clean install -DskipTests
.\mvnw spring-boot:run
```

**Runs on:** `http://localhost:8080`

### Key Backend API Endpoints

| Method | URL | Auth | Description |
|---|---|---|---|
| POST | `/api/auth/register` | None | Register a new user |
| POST | `/api/auth/login` | None | Returns a JWT token |
| POST | `/api/predict` | JWT | Proxy to AI Engine `/predict/` |
| POST | `/api/predict/extract-metrics` | JWT | Proxy to AI Engine `/extract-metrics/` |
| POST | `/api/predict/scan-project` | JWT | **NEW** — Proxy to AI Engine `/scan-project/` |
| POST | `/api/datasets/upload` | JWT | Upload `.csv`/`.arff`, calls AI Engine `/predict-csv/` |
| GET | `/api/datasets` | JWT | List uploaded datasets for current user |
| GET | `/api/reports/generate` | JWT | Download a PDF summary report |

---

## 3. Frontend Setup (React/Vite — Port 5173)

```powershell
cd frontend
npm install
npm run dev
```

**Runs on:** `http://localhost:5173`

---

## Running the Full System

Start services in this order:

```
1. MySQL       →  Start-Service wampmysqld64
2. AI Engine   →  cd ai-engine && uvicorn main:app --reload --port 8000
3. Backend     →  cd backend && .\mvnw spring-boot:run
4. Frontend    →  cd frontend && npm run dev
```

Then open **http://localhost:5173** in your browser.

---

## Testing the System with Data

### Step 1 — Register & Login
1. Go to `http://localhost:5173`.
2. Click **Register**, create an account (e.g. `admin` / `password123`).
3. Log in — you will receive a JWT token stored in `localStorage`.

### Step 2 — Manual Prediction (Live Prediction Engine)
1. Navigate to the **Predict** page.
2. Enter values for all 21 software metrics (LOC, Cyclomatic Complexity, Halstead metrics, etc.), or:
   - Click **Auto-Extract from File** and upload a `.py` / `.java` source file — the AI engine will extract the metrics automatically.
3. Click **Analyze Module**.
4. The result panel shows:
   - **Defective** (red) or **Clean Module** (green)
   - Confidence/probability score bar
   - XAI explanation of why the module was flagged

### Step 3 — Project Scanner (Real Codebases) ← NEW
1. Navigate to the **Project Scan** page from the sidebar.
2. Zip your entire project folder (right-click → *Send to → Compressed folder* on Windows).
3. Drag-and-drop or browse to upload the `.zip` file.
4. Click **Start Scan** — the AI engine will:
   - Walk every source file in the project (ignoring `node_modules`, `.git`, `dist`, etc.)
   - Extract cyclomatic complexity and Halstead metrics using **lizard** (multi-language) and **radon** (Python)
   - Run Bayesian defect prediction on each file individually
5. The report shows:
   - **Summary banner** — overall project health and defect percentage
   - **Stat cards** — total LOC, functions, overall risk score, critical/high/defective/clean counts
   - **Language breakdown** — bar chart of all languages detected in the project
   - **Risk distribution** — Critical / High / Medium / Low file counts
   - **File-by-file list** — filterable by risk level and language; expandable to show:
     - Detected issues (e.g. "High cyclomatic complexity", "No comments", "Functions too long")
     - Top 10 most complex functions with their CC scores and LOC
6. Click **Export Report** to download the full analysis as a `.json` file.

**Supported languages:** Java, C, C++, JavaScript, TypeScript, React/JSX, React/TSX, Python, C#, Go, Ruby, PHP, Swift, Kotlin, Rust, Scala, Vue, and more.

### Step 4 — Bulk Dataset Upload (NASA / Legacy Format)
1. Navigate to the **Datasets** page.
2. Click **Upload Dataset** and select a `.csv` or `.arff` file.
   - The CSV must have columns matching the NASA JM1 schema (21 metric columns).
3. The backend sends the file to the AI engine, which classifies every row.
4. The dataset card shows **total rows**, **defective count**, and **clean count**.

### Step 5 — Generate PDF Report
1. Navigate to the **Dashboard**.
2. Click **Generate Report** to download a PDF summarizing all analyzed datasets and defect statistics.

---

## Sample Test Data (CSV Format)

Use this header and paste rows into a `.csv` file to test bulk upload:

```csv
loc,v(g),ev(g),iv(g),n,v,l,d,i,e,b,t,lOCode,lOComment,lOBlank,locCodeAndComment,uniq_Op,uniq_Opnd,total_Op,total_Opnd,branchCount
24,5,1,3,63,309.13,0.11,9.5,32.54,2938.7,0.1,163.26,14,0,4,0,10,12,24,29,8
85,6,5,3,27,110.36,0.36,2.77,39.82,305.6,0.04,16.98,49,7,8,0,4,13,9,18,10
12,2,1,2,18,60.4,0.4,2.5,24.16,150.9,0.02,8.38,8,1,3,0,6,8,10,12,3
```

---

## Architecture Overview

```
[React Frontend :5173]
   - Dashboard, Predict, Project Scan, Datasets pages
        |  JWT + REST
        ▼
[Spring Boot Backend :8080]
   - JWT Auth Guard
   - User & Dataset DB (MySQL)
   - PDF Report Generator
   - Proxies /scan-project/ to AI Engine
        |  REST (no auth required between services)
        ▼
[FastAPI AI Engine :8000]
   - PCA Dimensionality Reduction
   - Gaussian Naive Bayes Classifier
   - Explainable AI (XAI) output
   - Source code metric extraction (radon — Python)
   - Multi-language metric extraction (lizard — Java, C++, JS, Go, etc.)
   - Project ZIP scanning → per-file defect report
```

---

## Supported Languages for Project Scanning

| Language | Extensions |
|---|---|
| Python | `.py` |
| Java | `.java` |
| C | `.c`, `.h` |
| C++ | `.cpp`, `.cc`, `.cxx`, `.hpp` |
| JavaScript | `.js` |
| React/JSX | `.jsx` |
| TypeScript | `.ts` |
| React/TSX | `.tsx` |
| C# | `.cs` |
| Go | `.go` |
| Ruby | `.rb` |
| PHP | `.php` |
| Swift | `.swift` |
| Kotlin | `.kt` |
| Rust | `.rs` |
| Scala | `.scala` |
| Vue | `.vue` |
