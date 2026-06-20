# proficientpro — AI Quality Intelligence for Construction

An AI-powered full-stack application that automatically converts construction photos into structured punch list items. Upload a photo, and the AI detects defects, categorizes them, assigns severity, and stores everything in MongoDB.

![proficientpro](https://img.shields.io/badge/AI-Powered-blue) ![FastAPI](https://img.shields.io/badge/FastAPI-0.115-green) ![React](https://img.shields.io/badge/React-18-blue) ![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-brightgreen)

---

## Architecture

```
┌──────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   React UI   │────▶│  FastAPI Backend  │────▶│  MongoDB Atlas   │
│  (Port 3000) │     │   (Port 8000)    │     │   (Cloud DB)     │
└──────────────┘     └────────┬─────────┘     └──────────────────┘
                              │
                     ┌────────▼─────────┐
                     │   Groq Cloud     │
                     │  Llama 4 Scout   │
                     └──────────────────┘
```

**How it works:**
1. User uploads a construction photo
2. Backend sends the image to Groq Vision API (Llama 4 Scout model)
3. AI analyzes the image and returns one consolidated defect per photo (title, category, severity, description)
4. Backend stores the punch item in MongoDB and returns updated items + stats in a single response
5. Frontend displays items in a card layout with filters and status management

---

## Tech Stack

| Layer     | Technology                                  |
|-----------|---------------------------------------------|
| Frontend  | React 18, Axios, Lucide Icons               |
| Backend   | FastAPI, Uvicorn, Motor (async MongoDB)      |
| AI Engine | Groq Cloud — Llama 4 Scout 17B (Vision)     |
| Database  | MongoDB Atlas (Motor async driver)           |
| DevOps    | Docker, Docker Compose                       |

---

## Quick Start

### Prerequisites
- Python 3.11+
- Node.js 18+
- MongoDB Atlas account (free tier works)
- Groq API key (free at [console.groq.com](https://console.groq.com))

### 1. Clone & Setup Environment

```bash
cd proficientpro/backend
cp .env.example .env
```

Edit `.env` with your credentials:
```
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/?retryWrites=true&w=majority
GROQ_API_KEY=your-groq-api-key-here
DATABASE_NAME=proficientpro
```

### 2. Start Backend

```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

The API is now live at `http://localhost:8000`. Check docs at `http://localhost:8000/docs`.

### 3. Start Frontend

```bash
cd frontend
npm install
npm start
```

Open `http://localhost:3000` in your browser.

### Alternative: Docker Compose

```bash
docker-compose up --build
```

---

## API Endpoints

### AI Analysis
| Method | Endpoint             | Description                                          |
|--------|----------------------|------------------------------------------------------|
| POST   | `/api/analyze`       | Analyze base64 image — returns item, all items & stats |
| POST   | `/api/analyze-upload` | Upload image file for analysis                       |

The `/api/analyze` endpoint returns everything in a single response (new items, full item list, and dashboard stats) to minimize API calls.

### Punch Items CRUD
| Method | Endpoint                    | Description                    |
|--------|-----------------------------|--------------------------------|
| GET    | `/api/punch-items`          | List all items (with filters)  |
| GET    | `/api/punch-items/{id}`     | Get single item                |
| POST   | `/api/punch-items`          | Create item manually           |
| PUT    | `/api/punch-items/{id}`     | Update item (status, severity) |
| DELETE | `/api/punch-items/{id}`     | Delete item                    |

### Dashboard
| Method | Endpoint                  | Description              |
|--------|---------------------------|--------------------------|
| GET    | `/api/stats`              | Overall statistics       |
| GET    | `/api/stats/by-category`  | Items grouped by category|

### Query Parameters for GET `/api/punch-items`
- `project_id` (default: "default")
- `severity` — Low, Medium, High, Critical
- `category` — Electrical, Plumbing, HVAC, Drywall, etc.
- `status` — Open, In Progress, Resolved, Verified

---

## MongoDB Schema

```json
{
  "_id": "ObjectId",
  "item_number": 1,
  "title": "Exposed wiring in wall",
  "category": "Electrical",
  "severity": "High",
  "description": "Unsecured wires protruding from junction boxes without covers.",
  "location": "Lobby, Building A",
  "status": "Open",
  "project_id": "default",
  "image_base64": "data:image/jpeg;base64,...",
  "created_at": "2026-04-09T10:00:00Z",
  "updated_at": "2026-04-09T10:00:00Z"
}
```

**Indexes:**
- `project_id` — fast project-scoped queries
- `severity` — filter by priority
- `category` — filter by trade
- `status` — filter by workflow state

---

## AI Detection — How It Works

The system uses **Groq Cloud** with the **Llama 4 Scout 17B** vision model for defect detection. This was chosen because:

1. **Free tier available** — get your API key from [console.groq.com](https://console.groq.com)
2. **Fast inference** — Groq's LPU delivers low-latency responses
3. **One item per photo** — AI consolidates all related defects into a single punch list item, avoiding duplicate entries
4. **Zero training data** — works immediately on any construction photo
5. **13+ categories** — handles Electrical, Plumbing, HVAC, Structural, Safety, and more without per-class training

The AI prompt is tuned for construction QA with severity guidelines:
- **Low**: Cosmetic (scratches, scuffs, minor paint)
- **Medium**: Functional but needs repair
- **High**: Safety or major functionality affected
- **Critical**: Immediate attention, safety hazard

---

## Project Structure

```
proficientpro/
├── backend/
│   ├── main.py            # FastAPI app, all endpoints
│   ├── database.py        # MongoDB connection (Motor async)
│   ├── models.py          # Pydantic schemas
│   ├── ai_service.py      # Groq Vision integration (Llama 4 Scout)
│   ├── requirements.txt
│   ├── Dockerfile
│   └── .env
├── frontend/
│   ├── public/index.html
│   ├── src/
│   │   ├── App.js         # Main React component
│   │   ├── api.js         # API service layer
│   │   ├── index.js       # Entry point
│   │   └── index.css      # Global styles
│   ├── package.json
│   └── Dockerfile
├── docker-compose.yml
└── README.md
```

---

## Getting Your Free Groq API Key

1. Go to [console.groq.com](https://console.groq.com)
2. Sign up / sign in (free, no credit card needed)
3. Go to **API Keys** → **Create API Key**
4. Copy the key and paste it into your `.env` file as `GROQ_API_KEY`

---

## Setting Up MongoDB Atlas

1. Go to [mongodb.com/atlas](https://www.mongodb.com/atlas) and create a free cluster
2. Create a database user (Database Access → Add New Database User)
3. Whitelist your IP (Network Access → Add IP Address → Allow Access from Anywhere for dev)
4. Get your connection string (Connect → Connect your application → Python 3.12+)
5. Paste the URI into your `.env` file

---

## License

Built for demonstration purposes — AI-powered construction quality inspection.