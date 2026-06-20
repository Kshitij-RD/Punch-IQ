from fastapi import FastAPI, HTTPException, UploadFile, File, Form
from fastapi.middleware.cors import CORSMiddleware
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from bson import ObjectId
from typing import Optional
import base64

from database import connect_to_mongo, close_mongo_connection, get_database
from models import (
    PunchItemCreate,
    PunchItemResponse,
    PunchItemUpdate,
    AIAnalysisRequest,
    AIAnalysisResponse,
)
from ai_service import analyze_image


@asynccontextmanager
async def lifespan(app: FastAPI):
    await connect_to_mongo()
    yield
    await close_mongo_connection()


app = FastAPI(
    title="proficientpro API",
    description="AI-Powered Construction Quality Intelligence",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ─── Helpers ──────────────────────────────────────────────

def serialize_item(item: dict) -> dict:
    """Convert MongoDB document to response format."""
    return PunchItemResponse(
        id=str(item["_id"]),
        item_number=item.get("item_number", 0),
        title=item["title"],
        category=item["category"],
        severity=item["severity"],
        description=item["description"],
        location=item.get("location", ""),
        status=item.get("status", "Open"),
        image_base64=item.get("image_base64"),
        created_at=item.get("created_at", datetime.now(timezone.utc).isoformat()),
        updated_at=item.get("updated_at", datetime.now(timezone.utc).isoformat()),
    ).model_dump()


async def get_next_item_number(project_id: str) -> int:
    """Get next sequential item number for a project."""
    db = get_database()
    last_item = await db.punch_items.find_one(
        {"project_id": project_id},
        sort=[("item_number", -1)],
    )
    return (last_item["item_number"] + 1) if last_item else 1


# ─── AI Analysis Endpoint ────────────────────────────────

@app.post("/api/analyze", response_model=AIAnalysisResponse)
async def analyze_photo(request: AIAnalysisRequest):
    """
    Upload a construction photo for AI-powered defect detection.
    Returns identified punch list items with categories and severity,
    plus updated full item list and stats (so frontend needs only 1 API call).
    """
    result = await analyze_image(request.image_base64, request.location)

    db = get_database()

    if not result.get("items"):
        # Still return current items + stats even if no new issues
        all_items = []
        async for item in db.punch_items.find({"project_id": request.project_id}).sort("item_number", -1):
            all_items.append(serialize_item(item))
        stats = await _compute_stats(request.project_id)
        return AIAnalysisResponse(
            items=[],
            analysis_summary=result.get("summary", "No issues found"),
            all_items=all_items,
            stats=stats,
        )

    saved_items = []
    now = datetime.now(timezone.utc).isoformat()

    for item_data in result["items"]:
        item_number = await get_next_item_number(request.project_id)
        doc = {
            "item_number": item_number,
            "title": item_data["title"],
            "category": item_data["category"],
            "severity": item_data["severity"],
            "description": item_data["description"],
            "location": request.location or "Not specified",
            "status": "Open",
            "project_id": request.project_id,
            "image_base64": request.image_base64,
            "created_at": now,
            "updated_at": now,
        }
        insert_result = await db.punch_items.insert_one(doc)
        doc["_id"] = insert_result.inserted_id
        saved_items.append(serialize_item(doc))

    # Fetch updated full list + stats in the same response
    all_items = []
    async for item in db.punch_items.find({"project_id": request.project_id}).sort("item_number", -1):
        all_items.append(serialize_item(item))
    stats = await _compute_stats(request.project_id)
                                                                                   
    return AIAnalysisResponse(
        items=saved_items,
        analysis_summary=result.get("summary", "Analysis complete"),
        all_items=all_items,
        stats=stats,
    )


@app.post("/api/analyze-upload")
async def analyze_upload(
    file: UploadFile = File(...),
    location: Optional[str] = Form("Not specified"),
    project_id: Optional[str] = Form("default"),
):
    """Upload a photo file directly for AI analysis."""
    contents = await file.read()
    image_base64 = base64.b64encode(contents).decode("utf-8")
    media_type = file.content_type or "image/jpeg"
    full_base64 = f"data:{media_type};base64,{image_base64}"

    request = AIAnalysisRequest(
        image_base64=full_base64,
        location=location,
        project_id=project_id,
    )
    return await analyze_photo(request)


# ─── CRUD Endpoints ──────────────────────────────────────

@app.get("/api/punch-items")
async def get_punch_items(
    project_id: str = "default",
    severity: Optional[str] = None,
    category: Optional[str] = None,
    status: Optional[str] = None,
):
    """Get all punch list items with optional filters."""
    db = get_database()
    query = {"project_id": project_id}
    if severity:
        query["severity"] = severity
    if category:
        query["category"] = category
    if status:
        query["status"] = status

    items = []
    async for item in db.punch_items.find(query).sort("item_number", -1):
        items.append(serialize_item(item))
    return {"items": items, "total": len(items)}


@app.get("/api/punch-items/{item_id}")
async def get_punch_item(item_id: str):
    """Get a single punch list item by ID."""
    db = get_database()
    item = await db.punch_items.find_one({"_id": ObjectId(item_id)})
    if not item:
        raise HTTPException(status_code=404, detail="Punch item not found")
    return serialize_item(item)


@app.post("/api/punch-items")
async def create_punch_item(item: PunchItemCreate):
    """Manually create a punch list item."""
    db = get_database()
    now = datetime.now(timezone.utc).isoformat()
    item_number = await get_next_item_number(item.project_id)

    doc = {
        "item_number": item_number,
        "title": item.title,
        "category": item.category,
        "severity": item.severity.value,
        "description": item.description,
        "location": item.location,
        "status": "Open",
        "project_id": item.project_id,
        "image_base64": item.image_base64,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.punch_items.insert_one(doc)
    doc["_id"] = result.inserted_id
    return serialize_item(doc)


@app.put("/api/punch-items/{item_id}")
async def update_punch_item(item_id: str, update: PunchItemUpdate):
    """Update a punch list item."""
    db = get_database()
    update_data = {k: v for k, v in update.model_dump().items() if v is not None}
    if not update_data:
        raise HTTPException(status_code=400, detail="No fields to update")

    if "severity" in update_data:
        update_data["severity"] = update_data["severity"].value
    if "status" in update_data:
        update_data["status"] = update_data["status"].value

    update_data["updated_at"] = datetime.now(timezone.utc).isoformat()

    result = await db.punch_items.update_one(
        {"_id": ObjectId(item_id)},
        {"$set": update_data},
    )
    if result.matched_count == 0:
        raise HTTPException(status_code=404, detail="Punch item not found")

    item = await db.punch_items.find_one({"_id": ObjectId(item_id)})
    return serialize_item(item)


@app.delete("/api/punch-items/{item_id}")
async def delete_punch_item(item_id: str):
    """Delete a punch list item."""
    db = get_database()
    result = await db.punch_items.delete_one({"_id": ObjectId(item_id)})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Punch item not found")
    return {"message": "Item deleted", "id": item_id}


# ─── Dashboard Stats ─────────────────────────────────────

async def _compute_stats(project_id: str) -> dict:
    """Shared helper to compute stats for a project."""
    db = get_database()
    pipeline = [
        {"$match": {"project_id": project_id}},
        {
            "$group": {
                "_id": None,
                "total": {"$sum": 1},
                "open": {"$sum": {"$cond": [{"$eq": ["$status", "Open"]}, 1, 0]}},
                "in_progress": {"$sum": {"$cond": [{"$eq": ["$status", "In Progress"]}, 1, 0]}},
                "resolved": {"$sum": {"$cond": [{"$eq": ["$status", "Resolved"]}, 1, 0]}},
                "critical": {"$sum": {"$cond": [{"$eq": ["$severity", "Critical"]}, 1, 0]}},
                "high": {"$sum": {"$cond": [{"$eq": ["$severity", "High"]}, 1, 0]}},
                "medium": {"$sum": {"$cond": [{"$eq": ["$severity", "Medium"]}, 1, 0]}},
                "low": {"$sum": {"$cond": [{"$eq": ["$severity", "Low"]}, 1, 0]}},
            }
        },
    ]
    results = await db.punch_items.aggregate(pipeline).to_list(1)
    if results:
        stats = results[0]
        del stats["_id"]
        return stats
    return {
        "total": 0, "open": 0, "in_progress": 0, "resolved": 0,
        "critical": 0, "high": 0, "medium": 0, "low": 0,
    }


@app.get("/api/stats")
async def get_stats(project_id: str = "default"):
    """Get dashboard statistics."""
    return await _compute_stats(project_id)


@app.get("/api/stats/by-category")
async def get_stats_by_category(project_id: str = "default"):
    """Get item counts grouped by category."""
    db = get_database()
    pipeline = [
        {"$match": {"project_id": project_id}},
        {"$group": {"_id": "$category", "count": {"$sum": 1}}},
        {"$sort": {"count": -1}},
    ]
    results = await db.punch_items.aggregate(pipeline).to_list(50)
    return [{"category": r["_id"], "count": r["count"]} for r in results]


@app.get("/")
async def root():
    return {"message": "proficientpro API - AI Quality Intelligence for Construction", "version": "1.0.0"}