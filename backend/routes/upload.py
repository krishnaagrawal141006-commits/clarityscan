import uuid
import json
import time
import random
from fastapi import APIRouter, UploadFile, File, HTTPException, Form
from pathlib import Path
import aiofiles
import os

router = APIRouter()

UPLOADS_DIR = Path("uploads")
DATA_DIR = Path("data")
UPLOADS_DIR.mkdir(exist_ok=True)
DATA_DIR.mkdir(exist_ok=True)

ALLOWED_EXTENSIONS = {".dcm", ".nii", ".nii.gz", ".png", ".jpg", ".jpeg", ".bmp", ".tiff"}


def _get_extension(filename: str) -> str:
    """Correctly extract extension, handling .nii.gz double extensions."""
    name = filename.lower()
    if name.endswith(".nii.gz"):
        return ".nii.gz"
    return Path(filename).suffix.lower()


@router.post("/upload")
async def upload_scan(
    file: UploadFile = File(...),
    scan_type: str = Form(default="brain"),
):
    ext = _get_extension(file.filename)
    if ext not in ALLOWED_EXTENSIONS:
        raise HTTPException(
            status_code=400,
            detail=f"Unsupported file type: {ext}. Allowed: {', '.join(ALLOWED_EXTENSIONS)}"
        )

    file_id = str(uuid.uuid4())
    save_path = UPLOADS_DIR / f"{file_id}{ext}"

    content = await file.read()
    async with aiofiles.open(save_path, "wb") as f:
        await f.write(content)

    size_bytes = len(content)

    metadata = {
        "file_id": file_id,
        "original_filename": file.filename,
        "extension": ext,
        "size_bytes": size_bytes,
        "upload_timestamp": time.time(),
        "status": "uploaded",
        "scan_type": scan_type,
        "patient_id": f"PT-{random.randint(10000, 99999)}",
        "study_date": time.strftime("%Y-%m-%d"),
        "modality": "MRI",
        "accession_number": f"ACC{random.randint(100000, 999999)}",
    }

    meta_path = DATA_DIR / f"{file_id}.json"
    async with aiofiles.open(meta_path, "w") as f:
        await f.write(json.dumps(metadata, indent=2))

    return metadata
