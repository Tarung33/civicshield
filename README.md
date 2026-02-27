# 🛡️ CivicShield

**AI-Powered Civic Protection & Accountability Platform**

> Turn individual citizen complaints into legally and data-backed systemic evidence that authorities, NGOs, and auditors can act on.

---

## 🎯 Problem

Millions of citizens face denial of basic entitlements — ration, pension, housing, healthcare. Individual complaints get lost in bureaucracy. There is no system to:
- Detect **patterns** across complaints
- Match complaints to **legal obligations**
- Generate **actionable evidence** for authorities

## 💡 Innovation

CivicShield uses AI to transform isolated complaints into systemic evidence:

1. **NLP Rule Matching** — Automatically maps complaints to legal/policy rules
2. **Complaint Clustering** — Groups related complaints using TF-IDF + cosine similarity
3. **Threshold-based Alerts** — Generates alerts only when systemic patterns emerge
4. **Explainable AI** — Every alert comes with a human-readable explanation of *why* it was generated

## 🏗️ Architecture

```
┌─────────────────────────────────────────────┐
│                  Frontend                    │
│  React + Vite + Recharts                    │
│  Dashboard │ Submit │ Tracker │ Alerts      │
└──────────────────┬──────────────────────────┘
                   │ REST API
┌──────────────────┴──────────────────────────┐
│              Express Server                  │
├──────────┬───────────┬───────────┬──────────┤
│Complaints│Entitlements│ Analytics │  Alerts  │
│ Service  │  Service   │  Engine   │  Engine  │
└──────────┴───────────┴───────────┴──────────┘
                   │
┌──────────────────┴──────────────────────────┐
│               AI / NLP Layer                 │
│  NLP Rule Matching │ TF-IDF Clustering      │
│  Evidence Report Generator                   │
└─────────────────────────────────────────────┘
```

## 🚀 How to Run

### Prerequisites
- Node.js 18+
- npm 9+

### Quick Start

**1. Start the backend:**
```bash
cd server
npm install
npm start
# Server runs on http://localhost:5000
```

**2. Start the frontend (in another terminal):**
```bash
cd client
npm install
npm run dev
# App runs on http://localhost:5173
```

**3. Open** `http://localhost:5173` in your browser.

## 📱 Demo Flow

1. **Dashboard** — View real-time stats, complaint trends, and active alerts
2. **Report Issue** — Submit a complaint with category, district, and description
3. **Complaint Tracker** — Browse all complaints, filter by category/status/district
4. **Alerts & Evidence** — Click "Run Analysis" to see AI-generated systemic alerts with explainability

## 🗂️ Project Structure

```
CivicShield/
├── server/               # Backend API
│   ├── server.js         # Express entry point
│   ├── ai/               # NLP, clustering, evidence generation
│   ├── services/         # Microservices (complaints, entitlements, analytics, alerts)
│   └── data/             # Mock seed data
├── client/               # Frontend
│   └── src/
│       ├── pages/        # Dashboard, Submit, Tracker, Alerts
│       ├── components/   # Navbar, Sidebar
│       └── api/          # API client
└── README.md
```

## 🔒 Security & Ethics

- **Privacy-by-Design** — No personal data stored
- **Transparent Outputs** — Every alert explains its reasoning
- **Anonymized Processing** — Complaints are used only for pattern detection

## 🗺️ Roadmap

| Phase | Features |
|-------|----------|
| **MVP** (current) | Complaint submission, AI clustering, alert generation |
| **Pilot** | Real government data integration, multi-language support, mobile app |
| **Scale** | Regional deployment, real-time alerting, NGO/auditor dashboard, API marketplace |

---

Built for hackathon impact. Designed for real-world scale. 🛡️
