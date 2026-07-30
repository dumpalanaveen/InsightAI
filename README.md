# InsightAI — AI Data Analyst Platform

A full-stack Generative AI application where users upload datasets (CSV/Excel) and
documents (PDF), then interact with a multi-agent AI analyst powered by **Google
Gemini**, **LangChain**, **LangGraph**, and **ChromaDB**.

---

## ✨ Features

- 🔐 **Authentication** — JWT-based register/login
- 📊 **Dataset upload** — CSV/Excel ingestion with automatic profiling (rows, columns, dtypes)
- 📄 **Document upload** — PDF ingestion with RAG indexing via LangChain + ChromaDB
- 💬 **AI Chat** — multi-agent conversational analyst powered by Gemini
- 🧠 **RAG** — context-aware answers grounded in your uploaded PDFs
- 🤖 **Multi-agent workflow (LangGraph)**:
  - **Supervisor** — routes each message to the right specialist agent(s)
  - **Data Agent** — calls pandas tools (stats, filters, aggregations, outliers, correlations)
  - **RAG Agent** — retrieves and answers from indexed PDFs
  - **Visualization Agent** — picks a chart type and generates a Plotly figure
  - **Recommendation Agent** — turns analysis into prioritized business recommendations
  - **Report Agent** — compiles everything into a downloadable PDF report
- 📈 **Analytics dashboard** — auto-generated charts (distribution, top categories, correlation heatmap, time series) + AI-written executive insights
- 🧾 **Reports** — one-click PDF report generation
- 🧠 **Memory**:
  - **Short-term** — full conversation history per session (SQLite)
  - **Long-term** — user preferences + persisted insight summaries reused across sessions (SQLite)

---

## 🏗️ Architecture

```
insightai/
├── backend/                     FastAPI application
│   ├── app/
│   │   ├── main.py              App entrypoint, router registration, CORS
│   │   ├── core/                Config, JWT/password security, shared deps
│   │   ├── db/                  SQLAlchemy engine + ORM models (app data + memory)
│   │   ├── schemas/              Pydantic request/response models
│   │   ├── routers/              auth, datasets, documents, chat, analytics, reports
│   │   ├── services/
│   │   │   ├── gemini_service.py    Gemini API wrapper
│   │   │   ├── rag_service.py       LangChain + ChromaDB ingestion/retrieval
│   │   │   ├── data_service.py      Pandas analysis tools
│   │   │   ├── viz_service.py       Plotly chart generation tools
│   │   │   ├── memory_service.py    Short/long-term memory (SQLite)
│   │   │   ├── report_service.py    PDF report builder (fpdf2)
│   │   │   └── agents/              LangGraph multi-agent workflow
│   │   │       ├── state.py         Shared agent state schema
│   │   │       ├── graph.py         Supervisor + graph wiring
│   │   │       ├── data_agent.py
│   │   │       ├── rag_agent.py
│   │   │       ├── viz_agent.py
│   │   │       ├── recommendation_agent.py
│   │   │       └── report_agent.py
│   │   └── utils/                File upload helpers
│   ├── storage/                  uploads/, chroma_db/, reports/, insightai.db (gitignored)
│   ├── requirements.txt
│   └── .env.example
│
└── frontend/                    React + Tailwind CSS (Vite)
    ├── src/
    │   ├── api/client.js         Axios client + endpoint wrappers
    │   ├── context/AuthContext.jsx
    │   ├── components/           Layout, ProtectedRoute, FileDropzone
    │   └── pages/                Login, Register, Dashboard, Datasets,
    │                             Documents, Chat, Analytics, Reports
    ├── package.json
    └── .env.example
```

### How a chat message flows through the system

1. React `Chat` page sends `{ message, dataset_id, conversation_id }` to `POST /api/chat`.
2. The chat router loads **short-term memory** (recent turns) and **long-term memory**
   (preferences + prior insights) from SQLite.
3. A **LangGraph** graph is built and invoked with this context.
4. The **Supervisor** node asks Gemini which agents are relevant (data / rag / viz /
   recommendation / report) and the graph runs only those nodes.
5. Each agent calls its underlying tool (pandas, ChromaDB retriever, Plotly, PDF writer)
   and asks Gemini to reason over the tool's raw output.
6. A **Synthesizer** node merges all agent outputs into one final answer.
7. The reply (plus any chart JSON) is saved to SQLite and returned to the frontend,
   which renders it with `react-plotly.js` and shows badges for which agents ran.

---

## 🚀 Setup

### Prerequisites
- Python 3.10+
- Node.js 18+
- A Google Gemini API key ([Google AI Studio](https://aistudio.google.com/app/apikey))

### 1. Backend

```bash
cd backend
python -m venv venv
source venv/bin/activate        # Windows: venv\Scripts\activate

pip install -r requirements.txt

cp .env.example .env
# Edit .env and set GOOGLE_API_KEY=your_key_here

uvicorn app.main:app --reload --port 8000
```

The API will be live at `http://localhost:8000`, with interactive docs at
`http://localhost:8000/docs`.

### 2. Frontend

```bash
cd frontend
npm install

cp .env.example .env
# Defaults to VITE_API_BASE_URL=http://localhost:8000

npm run dev
```

The app will be live at `http://localhost:5173`.

### 3. First run

1. Register an account in the UI.
2. Upload a CSV/Excel file on the **Datasets** page.
3. (Optional) Upload a PDF on the **Documents** page.
4. Go to **AI Chat**, select your dataset, and ask a question.
5. Visit **Analytics** for auto-generated charts + AI insights.
6. Visit **Reports** to generate and download a PDF summary.

---

## 🔑 Environment Variables

**backend/.env**

| Variable | Description |
|---|---|
| `SECRET_KEY` | JWT signing secret — set to a long random string in production |
| `DATABASE_URL` | SQLAlchemy URL (defaults to local SQLite file) |
| `GOOGLE_API_KEY` | Your Gemini API key |
| `GEMINI_MODEL` | Gemini model name (default `gemini-1.5-pro`) |
| `GEMINI_EMBEDDING_MODEL` | Gemini embedding model for RAG |
| `CHROMA_PERSIST_DIR` | Where Chroma persists its vector index |
| `UPLOAD_DIR` / `REPORT_DIR` | Local storage paths |
| `MAX_UPLOAD_MB` | Upload size limit |
| `FRONTEND_ORIGIN` | Allowed CORS origin |

**frontend/.env**

| Variable | Description |
|---|---|
| `VITE_API_BASE_URL` | Backend base URL |

---

## 🧪 Production notes

- Swap SQLite for Postgres by changing `DATABASE_URL` — the SQLAlchemy models require
  no changes.
- ChromaDB here runs in local/persistent mode; for multi-instance deployments, run it
  as a standalone server (`chromadb.HttpClient`).
- Add rate limiting and request validation middleware before public deployment.
- Move `SECRET_KEY` and `GOOGLE_API_KEY` into a secrets manager rather than `.env` in
  production.
- The single-file React bundle is fine for development; for production builds, consider
  route-based code-splitting (`React.lazy`) given `react-plotly.js`'s bundle size.

---

## 🛠️ Tech Stack

**Backend:** FastAPI · SQLAlchemy · SQLite · LangChain · LangGraph · ChromaDB ·
Google Gemini API · Pandas · Plotly · fpdf2 · JWT/bcrypt

**Frontend:** React 18 · React Router · Tailwind CSS · Axios · react-plotly.js ·
react-markdown · react-dropzone · Vite
