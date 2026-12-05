from fastapi import APIRouter

from ..llm.registry import list_models

router = APIRouter(prefix="/api", tags=["meta"])

FIELDS = [
    "Software Engineering", "Web Development", "Data Science", "AI / Machine Learning",
    "Cloud / DevOps", "Cybersecurity", "Product Management", "Business Analyst",
    "UI / UX Design", "Marketing", "Finance", "Human Resources",
]
COMPANIES = [
    "Google", "Microsoft", "Amazon", "Meta", "Apple", "Netflix", "Adobe", "Salesforce",
    "TCS", "Infosys", "Wipro", "Accenture", "Deloitte", "Flipkart", "Zomato", "A startup",
]
ROUND_TYPES = ["Mixed", "HR", "Technical", "Behavioural"]
DIFFICULTIES = ["Easy", "Medium", "Hard"]


@router.get("/health")
def health():
    return {"status": "ok"}


@router.get("/options")
def options():
    return {"fields": FIELDS, "companies": COMPANIES, "round_types": ROUND_TYPES,
            "difficulties": DIFFICULTIES}


@router.get("/models")
def models():
    return list_models()
