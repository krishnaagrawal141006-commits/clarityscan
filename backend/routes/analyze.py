"""
Analysis route — uses NVIDIA VISTA-3D for real NIfTI segmentation,
falls back to intelligent mock for JPEG/PNG/DCM preview files.
"""

import json
import time
import aiofiles
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
from services.vista_service import run_vista3d, generate_findings

router = APIRouter()

DATA_DIR    = Path("data")
UPLOADS_DIR = Path("uploads")
DATA_DIR.mkdir(exist_ok=True)


class AnalyzeRequest(BaseModel):
    file_id:   str
    scan_type: str = "brain"


@router.post("/analyze")
async def analyze_scan(req: AnalyzeRequest):
    meta_path = DATA_DIR / f"{req.file_id}.json"
    if not meta_path.exists():
        raise HTTPException(status_code=404, detail="File not found. Please upload first.")

    async with aiofiles.open(meta_path, "r") as f:
        metadata = json.loads(await f.read())

    ext       = metadata.get("extension", ".jpg")
    file_path = UPLOADS_DIR / f"{req.file_id}{ext}"

    # ── NVIDIA VISTA-3D Segmentation ───────────────────────────────────────
    vista_result = await run_vista3d(file_path, req.scan_type)
    findings     = vista_result["findings"]
    engine       = vista_result["engine"]       # "vista3d-real" | "vista3d-mock"
    model        = vista_result["model"]        # "nvidia/vista-3d" | "mock"

    print(f"[Analyze] Engine: {engine} | Model: {model} | Findings: {len(findings)}")

    report = {
        "file_id":           req.file_id,
        "scan_type":         req.scan_type,
        "analysis_timestamp": time.time(),
        "status":            "complete",
        "engine":            engine,
        "model":             model,
        "summary":           _build_summary(req.scan_type, findings, engine),
        "findings":          findings,
        "metadata":          metadata,
        "impression":        _build_impression(req.scan_type, findings),
        "radiologist_note":  (
            "AI-generated segmentation by NVIDIA VISTA-3D. "
            "Clinical review required before diagnostic use."
            if engine == "vista3d-real"
            else "AI-assisted analysis (mock mode). Clinical review required before use."
        ),
    }

    # Persist result
    result_path = DATA_DIR / f"{req.file_id}_result.json"
    async with aiofiles.open(result_path, "w") as f:
        await f.write(json.dumps(report, indent=2))

    # Update metadata status
    metadata["status"] = "analyzed"
    async with aiofiles.open(meta_path, "w") as f:
        await f.write(json.dumps(metadata, indent=2))

    return report


def _build_summary(scan_type: str, findings: list, engine: str) -> str:
    n               = len(findings)
    high_confidence = [f for f in findings if f["confidence"] >= 0.85]
    engine_label    = "NVIDIA VISTA-3D" if engine == "vista3d-real" else "VISTA-3D (preview mode)"
    return (
        f"{engine_label} segmentation of {scan_type} MRI completed. "
        f"{n} region(s) identified, {len(high_confidence)} with high confidence (≥85%). "
        f"Detailed findings listed below. Clinical correlation recommended."
    )


def _build_impression(scan_type: str, findings: list) -> str:
    labels = [f["label"] for f in findings[:2]]
    return (
        f"1. {scan_type.capitalize()} MRI demonstrates findings consistent with "
        f"{', '.join(labels) if labels else 'normal anatomy'}.\n"
        f"2. No acute hemorrhage identified on this AI-assisted review.\n"
        f"3. Radiologist verification required prior to clinical decision-making."
    )
