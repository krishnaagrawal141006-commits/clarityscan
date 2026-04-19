import json
import aiofiles
from fastapi import APIRouter, HTTPException
from pathlib import Path

router = APIRouter()

DATA_DIR = Path("data")
DATA_DIR.mkdir(exist_ok=True)


@router.get("/report/{file_id}")
async def get_report(file_id: str):
    result_path = DATA_DIR / f"{file_id}_result.json"
    if not result_path.exists():
        raise HTTPException(status_code=404, detail="Report not found. Run /analyze first.")

    async with aiofiles.open(result_path, "r") as f:
        report = json.loads(await f.read())

    return report


@router.get("/studies")
async def list_studies():
    studies = []
    for p in DATA_DIR.glob("*.json"):
        if "_result" in p.name:
            continue
        async with aiofiles.open(p, "r") as f:
            try:
                meta = json.loads(await f.read())
                studies.append(meta)
            except Exception:
                continue
    # Sort by upload_timestamp desc
    studies.sort(key=lambda x: x.get("upload_timestamp", 0), reverse=True)
    return {"studies": studies, "total": len(studies)}
