from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime
from enum import Enum


class Severity(str, Enum):
    LOW = "Low"
    MEDIUM = "Medium"
    HIGH = "High"
    CRITICAL = "Critical"


class Status(str, Enum):
    OPEN = "Open"
    IN_PROGRESS = "In Progress"
    RESOLVED = "Resolved"
    VERIFIED = "Verified"


class PunchItemCreate(BaseModel):
    title: str
    category: str
    severity: Severity
    description: str
    location: str
    image_base64: Optional[str] = None
    project_id: str = "default"


class PunchItemResponse(BaseModel):
    id: str
    item_number: int
    title: str
    category: str
    severity: str
    description: str
    location: str
    status: str
    image_base64: Optional[str] = None
    created_at: str
    updated_at: str


class PunchItemUpdate(BaseModel):
    title: Optional[str] = None
    category: Optional[str] = None
    severity: Optional[Severity] = None
    description: Optional[str] = None
    location: Optional[str] = None
    status: Optional[Status] = None


class AIAnalysisRequest(BaseModel):
    image_base64: str
    location: Optional[str] = "Not specified"
    project_id: str = "default"


class AIAnalysisResponse(BaseModel):
    items: list[PunchItemResponse]
    analysis_summary: str
    all_items: list[PunchItemResponse] = []
    stats: dict = {}