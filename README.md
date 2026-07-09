# PhishGuard AI

> Detect phishing. Explain the risk. Protect users.

PhishGuard AI is an enterprise-grade, production-ready cybersecurity platform that uses an advanced two-track machine learning pipeline to detect phishing URLs and explain their risks to security officers in real-time. 

Designed with a modern, performance-first dark aesthetic, the platform implements a modular monolith backend that orchestrates multiple pluggable analysis layers, followed by a detailed Explainable AI pipeline that renders native feature weights and SHAP contributions.

---

## 🚀 Key Features

- 🛡️ **Enterprise-First Security Dashboard** – Clean, minimal, dark-mode first design focused on visual clarity, soft shadows, and restricted glassmorphism.
- ⚡ **Two-Track Pipeline Architecture** – Separates synchronous Fast Path checks (<1s) from background Deep Path analysis (<20s) utilizing Celery queues.
- 🧩 **Pluggable Analyzer Registry** – Auto-discovers and executes 7 independent heuristic analyzers (URL, Domain, DNS, SSL, HTML, JavaScript, Redirect) and a ML baseline.
- 🧠 **Explainable AI Framework** – Three tiers of explainability: Level 1 (Plain narrative), Level 2 (Native feature weights), and Level 3 (SHAP force parameters gated to admin audit).
- 📈 **Real-time Metrics & Charts** – Features interactive Recharts Area/Pie distributions of threat severity levels (Safe, Low, Medium, High, Critical) and classifier confidence.
- 📊 **Observability & Health Monitoring** – Includes Prometheus metrics, request ID tracing, structured logging, and health readiness endpoints.

---

## 🏗️ Architecture & Data Flow

PhishGuard AI divides analysis execution into a lightweight, high-performance synchronous path and a deep asynchronous scan.

### System Architecture Flowchart
```mermaid
graph TD
    Client[Client UI / API Client] -->|POST /api/v1/scanner/scan| Gateway[FastAPI Gateway]
    Gateway -->|Auth Check| JWT[JWT Auth Middleware]
    JWT -->|Extract Domain| Normalizer[Domain Normalizer]
    Normalizer -->|Run Cheap/Medium tracks| FastPath[Fast Path Execution Track]
    
    subgraph Fast Path Analyzers
        FastPath --> URL[URL Analyzer]
        FastPath --> DOM[Domain Analyzer]
        FastPath --> DNS[DNS Analyzer]
        FastPath --> SSL[SSL Analyzer]
    end

    URL & DOM & DNS & SSL -->|Collect Feature Vectors| FastRisk[Fast Path Risk Engine]
    FastRisk -->|Fast Score < 15| CacheTrusted[Trusted Domain - Short Circuit]
    CacheTrusted -->|Immediate Response| Client
    
    FastRisk -->|Fast Score >= 15| SuspectDomain[Suspicious Domain - Trigger Deep Path]
    SuspectDomain -->|1. Return Initial Score| Client
    SuspectDomain -->|2. Enqueue Background Task| Celery[Celery Queue broker: Redis]
    
    Celery -->|High Priority Queue| DeepPath[Deep Path Worker]
    
    subgraph Deep Path Analyzers
        DeepPath --> HTML[HTML Analyzer]
        DeepPath --> JS[JavaScript Analyzer]
        DeepPath --> RED[Redirect Analyzer]
        DeepPath --> ML[Logistic Regression ML Engine]
    end

    HTML & JS & RED & ML -->|Consolidate Features| DeepRisk[Risk & Explainability Pipeline]
    DeepRisk -->|Compute Final Score| DB[(PostgreSQL Database)]
    DeepRisk -->|Upload artifacts| S3[(S3/MinIO Object Storage)]
    
    Client -->|Poll /status| DB
```

---

## 🛠️ Technology Stack

### Frontend
- **Framework**: React 19, Vite, TypeScript
- **Styling**: Tailwind CSS v4, Plus Jakarta Sans & Inter typography
- **State Management**: Zustand
- **Icons & Visuals**: Lucide React
- **Charts**: Recharts (fully realigned to brand palettes)

### Backend
- **Web Framework**: FastAPI (Async-first, Python 3.12+)
- **Database ORM**: SQLAlchemy 2.0 (PostgreSQL async pg driver)
- **Task Queue**: Celery (integrated with Redis)
- **Machine Learning**: Scikit-Learn (Logistic Regression baseline model)
- **Logging & Observability**: Loguru, Prometheus Client, `/health` endpoints
- **Security**: PyJWT (Refresh token rotation), bcrypt password hashing

---

## 📂 Project Structure

```
.
├── backend/                             # FastAPI Monolith Backend
│   ├── app/
│   │   ├── core/                        # Global configs & JWT security helpers
│   │   ├── database/                    # Connection pools & ORM bases
│   │   ├── features/                    # Feature-based architecture folders
│   │   │   ├── auth/                    # /register, /login, /refresh routers
│   │   │   ├── users/                   # Profiles & RoleChecker RBAC middlewares
│   │   │   └── scanner/                 # Scanner routers, risk pipeline & orchestrator
│   │   │       ├── analysis/            # 7 pluggable analyzers + MLAnalyzer
│   │   │       └── ml/                  # Trained Logistic Regression model store
│   │   └── workers/                     # Celery brokers, priority queues & task definitions
│   ├── scripts/                         # ML training & pipeline diagnostic test scripts
│   └── requirements.txt                 # Backend Python package dependencies
│
└── src/                                 # React 19 Frontend
    ├── app/                             # Global routes, loaders, & router configurations
    ├── components/                      # Global UI components (Cards, Badges, RiskGauges)
    ├── features/                        # Feature-based pages (Scanner, Dashboard, History)
    └── index.css                        # CSS theme variables mapping Tailwind v4 tokens
```

---

## 🔧 Installation & Setup

### Prerequisites
- Node.js (v18+)
- Python (3.12+)
- PostgreSQL & Redis (local or dockerized)

### 1. Backend Setup
1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a virtual environment:
   ```bash
   python -m venv .venv
   # Windows:
   .venv\Scripts\activate
   # macOS/Linux:
   source .venv/bin/activate
   ```
3. Install dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Copy the environment variables template and configure your parameters:
   ```bash
   cp .env.example .env
   ```
5. Train the baseline Machine Learning model:
   ```bash
   python scripts/train_baseline.py
   ```
6. Run the diagnostic pipeline script to verify all 7 analyzers and ML predictions pass tests:
   ```bash
   python scripts/test_pipeline.py
   ```
7. Start the FastAPI development server:
   ```bash
   uvicorn app.main:app --port 8000 --reload
   ```

### 2. Frontend Setup
1. Navigate back to the project root:
   ```bash
   cd ..
   ```
2. Install npm packages:
   ```bash
   npm install
   ```
3. Run the development server:
   ```bash
   npm run dev
   ```
4. Build the production client bundle:
   ```bash
   npm run build
   ```

---

## 📈 Performance & Security Budgets

- **URL Lexical Heuristics**: `< 10ms`
- **Fast Path Feature Extraction**: `< 300ms`
- **Machine Learning Inference**: `< 50ms`
- **Fast Path API Response**: `< 800ms`
- **Deep Analysis Completion**: `< 20s`
- **Visual Aesthetic Radii**: Buttons (`10px`), Inputs (`10px`), Cards (`14px`), Dialogs (`18px`), Tables (`12px`), Badges (`Pill`).

---

## 📜 License

Distributed under the MIT License. See `LICENSE` for more information.
