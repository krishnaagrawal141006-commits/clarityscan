"""
Emergency Triage AI — /triage/*
Real-time patient triage assessment using NVIDIA NIM + rule-based fallback.

Endpoints:
  POST /triage/assess      — Assess a patient and return triage level
  GET  /triage/patients    — List all currently waiting patients
  DELETE /triage/patients/{patient_id} — Discharge a patient

Triage Levels:
  RED    — Immediate (life-threatening)
  ORANGE — Urgent (serious)
  YELLOW — Moderate (non-urgent)
  GREEN  — Low priority (minor)
"""

import json
import os
import uuid
import httpx
from datetime import datetime
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Optional

router = APIRouter()

# ============================================================
# API CONFIG
# ============================================================
NVIDIA_API_KEY = os.getenv(
    "NVIDIA_API_KEY",
    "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"
)
NVIDIA_CHAT_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
NVIDIA_CHAT_MODEL = "meta/llama-3.3-70b-instruct"

# ============================================================
# IN-MEMORY PATIENT STORE  (cleared on server restart)
# ============================================================
_patients: dict[str, dict] = {}

# ============================================================
# REQUEST / RESPONSE MODELS
# ============================================================
class Vitals(BaseModel):
    bp_systolic: Optional[int] = None      # mmHg
    bp_diastolic: Optional[int] = None     # mmHg
    pulse: Optional[int] = None            # bpm
    oxygen: Optional[int] = None           # SpO2 %
    temperature: Optional[float] = None    # °F
    respiratory_rate: Optional[int] = None # breaths/min


class TriageRequest(BaseModel):
    name: str
    age: int
    gender: str
    symptoms: list[str] = []
    vitals: Vitals = Vitals()
    medical_history: list[str] = []
    language: str = "en-IN"


class TriageResponse(BaseModel):
    model_config = {"protected_namespaces": ()}
    patient_id: str
    name: str
    age: int
    gender: str
    triage_level: str         # RED / ORANGE / YELLOW / GREEN
    risk_score: int           # 0–100
    probable_condition: str
    time_to_doctor: str       # "3 min" / "15 min" / "30 min" / "60 min"
    reasoning: str
    vitals_flags: list[str]
    symptoms: list[str]
    vitals: dict
    timestamp: str
    model_used: str


class PatientListItem(BaseModel):
    model_config = {"protected_namespaces": ()}
    patient_id: str
    name: str
    age: int
    gender: str
    triage_level: str
    risk_score: int
    probable_condition: str
    time_to_doctor: str
    timestamp: str
    symptoms: list[str]
    vitals: dict
    vitals_flags: list[str]
    reasoning: str


# ============================================================
# TRIAGE SYSTEM PROMPT
# ============================================================
TRIAGE_SYSTEM_PROMPT = """\
You are an expert emergency medicine AI triage assistant in a hospital emergency department.

Analyze the patient data below and provide a structured triage assessment.

PATIENT DATA:
{patient_json}

TRIAGE LEVELS (choose exactly one):
- RED    = Immediate life threat, doctor needed in ≤3 minutes (e.g., cardiac arrest, respiratory failure, stroke, severe trauma, septic shock)
- ORANGE = Urgent, doctor needed in ≤15 minutes (e.g., chest pain, high fever with altered consciousness, severe pain, significant injury)
- YELLOW = Moderate, doctor needed in ≤30 minutes (e.g., moderate pain, stable vital signs but concerning symptoms)
- GREEN  = Low priority, doctor needed in ≤60 minutes (e.g., minor injuries, mild symptoms, non-urgent complaints)

VITAL SIGNS THRESHOLDS (use as guide):
- SpO2 <90%: RED; 90-94%: ORANGE
- Pulse <40 or >130: RED; <50 or >110: ORANGE
- BP systolic <80 or >180: RED; <90 or >160: ORANGE
- Temperature >104°F: ORANGE; >103°F: YELLOW
- Respiratory rate <8 or >30: RED; >20: ORANGE

Respond ONLY with a JSON object, no markdown, no explanation outside JSON:
{{
  "triage_level": "RED|ORANGE|YELLOW|GREEN",
  "risk_score": <integer 0-100, higher means more critical>,
  "probable_condition": "<concise 3-6 word medical condition>",
  "time_to_doctor": "<exact: 3 min|15 min|30 min|60 min>",
  "vitals_flags": ["<flag1>", "<flag2>"],
  "reasoning": "<2-3 sentence clinical reasoning>"
}}
"""

# ============================================================
# RULE-BASED FALLBACK
# ============================================================
def _rule_based_triage(req: TriageRequest) -> dict:
    """Deterministic triage based on vitals + symptoms when AI is unavailable."""
    v = req.vitals
    symptoms_lower = [s.lower() for s in req.symptoms]
    vitals_flags = []
    score = 20  # baseline

    # ---- Vitals analysis ----
    if v.oxygen is not None:
        if v.oxygen < 90:
            score = max(score, 85)
            vitals_flags.append(f"Critical SpO2: {v.oxygen}%")
        elif v.oxygen < 94:
            score = max(score, 65)
            vitals_flags.append(f"Low SpO2: {v.oxygen}%")

    if v.pulse is not None:
        if v.pulse < 40 or v.pulse > 130:
            score = max(score, 88)
            vitals_flags.append(f"Critical pulse: {v.pulse} bpm")
        elif v.pulse < 50 or v.pulse > 110:
            score = max(score, 65)
            vitals_flags.append(f"Abnormal pulse: {v.pulse} bpm")

    if v.bp_systolic is not None:
        if v.bp_systolic < 80 or v.bp_systolic > 180:
            score = max(score, 85)
            vitals_flags.append(f"Critical BP: {v.bp_systolic}/{v.bp_diastolic or '?'} mmHg")
        elif v.bp_systolic < 90 or v.bp_systolic > 160:
            score = max(score, 65)
            vitals_flags.append(f"High BP: {v.bp_systolic}/{v.bp_diastolic or '?'} mmHg")

    if v.temperature is not None:
        if v.temperature >= 104:
            score = max(score, 70)
            vitals_flags.append(f"Dangerous fever: {v.temperature}°F")
        elif v.temperature >= 103:
            score = max(score, 55)
            vitals_flags.append(f"High fever: {v.temperature}°F")

    if v.respiratory_rate is not None:
        if v.respiratory_rate < 8 or v.respiratory_rate > 30:
            score = max(score, 87)
            vitals_flags.append(f"Critical respiratory rate: {v.respiratory_rate}/min")

    # ---- Symptom analysis ----
    critical_symptoms = ["chest pain", "cardiac", "heart attack", "stroke", "unconscious",
                         "breathing difficulty", "respiratory failure", "coma", "seizure",
                         "internal bleeding", "trauma", "anaphylaxis"]
    urgent_symptoms = ["severe pain", "high fever", "shortness of breath", "vomiting blood",
                       "severe headache", "altered consciousness", "inability to walk"]
    moderate_symptoms = ["fever", "abdominal pain", "nausea", "dizziness", "moderate pain",
                         "rash", "joint pain", "persistent cough"]

    for cs in critical_symptoms:
        if any(cs in s for s in symptoms_lower):
            score = max(score, 82)

    for us in urgent_symptoms:
        if any(us in s for s in symptoms_lower):
            score = max(score, 63)

    for ms in moderate_symptoms:
        if any(ms in s for s in symptoms_lower):
            score = max(score, 42)

    # ---- Age factor ----
    if req.age >= 70:
        score = min(100, score + 10)
    elif req.age >= 60:
        score = min(100, score + 5)

    # ---- Determine level ----
    if score >= 80:
        level = "RED"
        time_to_doctor = "3 min"
        condition = "Critical Emergency"
        reasoning = ("Patient presents with severely abnormal vitals and/or critical symptoms. "
                     "Immediate physician evaluation is required to prevent life-threatening deterioration.")
    elif score >= 60:
        level = "ORANGE"
        time_to_doctor = "15 min"
        condition = "Urgent Medical Condition"
        reasoning = ("Patient has significant abnormalities in vitals or presents with urgent symptoms. "
                     "Prompt physician evaluation within 15 minutes is required.")
    elif score >= 40:
        level = "YELLOW"
        time_to_doctor = "30 min"
        condition = "Moderate Condition"
        reasoning = ("Patient is stable but presents with concerning symptoms that require evaluation. "
                     "A physician should assess within 30 minutes.")
    else:
        level = "GREEN"
        time_to_doctor = "60 min"
        condition = "Low Priority Complaint"
        reasoning = ("Patient presents with mild or non-urgent symptoms. "
                     "Stable for now; physician can evaluate within the hour.")

    return {
        "triage_level": level,
        "risk_score": score,
        "probable_condition": condition,
        "time_to_doctor": time_to_doctor,
        "vitals_flags": vitals_flags,
        "reasoning": reasoning,
    }


# ============================================================
# NVIDIA NIM CALL
# ============================================================
async def _call_nvidia_triage(req: TriageRequest) -> dict:
    """Call NVIDIA NIM to get structured triage assessment."""
    patient_data = {
        "name": req.name,
        "age": req.age,
        "gender": req.gender,
        "symptoms": req.symptoms,
        "vitals": req.vitals.model_dump(exclude_none=True),
        "medical_history": req.medical_history,
    }

    prompt = TRIAGE_SYSTEM_PROMPT.format(
        patient_json=json.dumps(patient_data, indent=2)
    )

    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    payload = {
        "model": NVIDIA_CHAT_MODEL,
        "messages": [{"role": "user", "content": prompt}],
        "temperature": 0.1,  # Low temperature for consistent triage decisions
        "top_p": 0.9,
        "max_tokens": 400,
        "stream": False,
    }

    async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
        resp = await client.post(NVIDIA_CHAT_URL, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        content = data["choices"][0]["message"]["content"].strip()

    # Parse JSON from response
    # Strip potential markdown code fences
    if content.startswith("```"):
        lines = content.split("\n")
        content = "\n".join(lines[1:-1] if lines[-1] == "```" else lines[1:])

    return json.loads(content)


# ============================================================
# ROUTE: POST /triage/assess
# ============================================================
@router.post("/triage/assess", response_model=TriageResponse)
async def assess_patient(req: TriageRequest):
    """
    Analyze patient data and assign a triage level using AI or rule-based fallback.
    """
    if not req.name.strip():
        raise HTTPException(status_code=400, detail="Patient name is required.")
    if req.age < 0 or req.age > 120:
        raise HTTPException(status_code=400, detail="Invalid age.")

    model_used = "rule-based"
    assessment = {}

    # ── 1. Try NVIDIA NIM ──────────────────────────────────
    if NVIDIA_API_KEY:
        try:
            assessment = await _call_nvidia_triage(req)
            model_used = NVIDIA_CHAT_MODEL
            print(f"[Triage] AI assessed {req.name}: {assessment.get('triage_level')}")
        except Exception as e:
            print(f"[Triage] NVIDIA NIM failed: {e}. Using rule-based fallback.")

    # ── 2. Rule-based fallback ─────────────────────────────
    if not assessment:
        assessment = _rule_based_triage(req)
        model_used = "rule-based"
        print(f"[Triage] Rule-based assessed {req.name}: {assessment.get('triage_level')}")

    # ── 3. Build & store patient record ───────────────────
    patient_id = str(uuid.uuid4())[:8].upper()
    timestamp = datetime.utcnow().strftime("%Y-%m-%dT%H:%M:%SZ")

    patient_record = {
        "patient_id": patient_id,
        "name": req.name,
        "age": req.age,
        "gender": req.gender,
        "symptoms": req.symptoms,
        "vitals": req.vitals.model_dump(exclude_none=True),
        "medical_history": req.medical_history,
        "triage_level": assessment.get("triage_level", "YELLOW"),
        "risk_score": int(assessment.get("risk_score", 50)),
        "probable_condition": assessment.get("probable_condition", "Unknown"),
        "time_to_doctor": assessment.get("time_to_doctor", "30 min"),
        "vitals_flags": assessment.get("vitals_flags", []),
        "reasoning": assessment.get("reasoning", ""),
        "timestamp": timestamp,
        "model_used": model_used,
    }

    _patients[patient_id] = patient_record

    return TriageResponse(**patient_record)


# ============================================================
# ROUTE: GET /triage/patients
# ============================================================
@router.get("/triage/patients", response_model=list[PatientListItem])
async def list_patients():
    """
    Return all patients currently in the triage queue,
    sorted by severity (RED first).
    """
    level_order = {"RED": 0, "ORANGE": 1, "YELLOW": 2, "GREEN": 3}
    sorted_patients = sorted(
        _patients.values(),
        key=lambda p: (level_order.get(p["triage_level"], 4), -p["risk_score"])
    )
    return [PatientListItem(**p) for p in sorted_patients]


# ============================================================
# ROUTE: DELETE /triage/patients/{patient_id}
# ============================================================
@router.delete("/triage/patients/{patient_id}")
async def discharge_patient(patient_id: str):
    """Remove a patient from the triage queue (discharge)."""
    if patient_id not in _patients:
        raise HTTPException(status_code=404, detail="Patient not found.")
    del _patients[patient_id]
    return {"message": f"Patient {patient_id} discharged successfully."}


# ============================================================
# ROUTE: DELETE /triage/patients  (clear all)
# ============================================================
@router.delete("/triage/patients")
async def clear_all_patients():
    """Clear entire triage queue."""
    _patients.clear()
    return {"message": "All patients cleared."}
