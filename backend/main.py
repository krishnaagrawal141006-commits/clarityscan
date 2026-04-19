from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pathlib import Path

from routes.upload import router as upload_router
from routes.analyze import router as analyze_router
from routes.report import router as report_router
from routes.explain import router as explain_router
from routes.chat import router as chat_router
from routes.triage import router as triage_router

app = FastAPI(
    title="ClarityScan API",
    description="Clinical MRI segmentation and analysis backend",
    version="2.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Serve uploaded files statically
uploads_dir = Path("uploads")
uploads_dir.mkdir(exist_ok=True)
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# Routers
app.include_router(upload_router, tags=["Upload"])
app.include_router(analyze_router, tags=["Analysis"])
app.include_router(report_router, tags=["Reports"])
app.include_router(explain_router, tags=["AI Explainer"])
app.include_router(chat_router, tags=["Patient Chat"])
app.include_router(triage_router, tags=["Emergency Triage"])


@app.get("/health")
def health():
    return {"status": "ok", "service": "ClarityScan API v2"}


@app.get("/")
def root():
    return {"message": "ClarityScan API — see /docs"}
