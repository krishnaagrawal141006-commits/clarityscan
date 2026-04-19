"""
Patient Chatbot — /chat/patient
Answers patient questions about their condition in simple, calm language.

Also provides /chat/analyze-impression — plain-language AI analysis of
the MRI Impression + Findings, with optional language targeting.

Priority chain (same as explain.py):
  1. NVIDIA NIM  — meta/llama-3.3-70b-instruct  (fast, good enough for chat)
  2. Rule-based  — offline fallback
"""

import json
import os
import aiofiles
import httpx
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path

router = APIRouter()
DATA_DIR = Path("data")
DATA_DIR.mkdir(exist_ok=True)

# ============================================================
# API KEYS
# ============================================================
NVIDIA_API_KEY = os.getenv(
    "NVIDIA_API_KEY",
    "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"
)
NVIDIA_CHAT_URL = "https://integrate.api.nvidia.com/v1/chat/completions"
NVIDIA_CHAT_MODEL = "meta/llama-3.3-70b-instruct"

# ============================================================
# SYSTEM PROMPT — patient-facing chatbot
# ============================================================
# Uses {patient_data} and {user_message} as runtime placeholders.
PATIENT_CHAT_SYSTEM_PROMPT_TEMPLATE = """\
You are a patient-facing medical assistant chatbot.

You are inside a Patient Chat Modal and have access to patient data.

Your task:
- Answer user questions based on the selected patient's data
- Explain everything in simple, non-technical language
- Be calm, clear, and helpful

DO NOT:
- Use medical jargon
- Show raw AI/clinical output
- Show confidence scores or percentages
- Use alarming words like "critical", "fatal"

DO:
- Use simple explanations
- Give short, clear answers
- Suggest next steps (e.g., consult doctor, tests)

-----------------------------------

PATIENT DATA:
{patient_data}

-----------------------------------

USER QUESTION:
{user_message}

-----------------------------------

RESPONSE FORMAT:
- 2–4 lines maximum
- Simple English
- Friendly tone

Example:
"There are some signs of a possible heart-related issue. It would be a good idea to visit a doctor soon and get basic tests like an ECG done."

-----------------------------------

Always include:
"This is an AI-generated explanation. Please consult a doctor."

Only return the answer text.\
"""

# ============================================================
# REQUEST & RESPONSE MODELS
# ============================================================
class ChatRequest(BaseModel):
    patient_id: str       # used to look up cached explanation
    question: str
    # Optional extra fields the frontend may send for richer context
    risk_level: str = ""
    symptoms: str = ""
    findings: list = []
    recommendations: list = []

class ChatResponse(BaseModel):
    model_config = {"protected_namespaces": ()}
    reply: str
    model_used: str


# ============================================================
# REQUEST MODEL: Impression Analysis
# ============================================================
class ImpressionAnalysisRequest(BaseModel):
    impression: str = ""     # raw clinical impression text (optional)
    findings: list = []      # list of finding objects
    scan_type: str = "spine"
    language: str = "en-IN"  # target language code e.g. hi-IN, ta-IN


class ImpressionAnalysisResponse(BaseModel):
    model_config = {"protected_namespaces": ()}
    analysis: str            # plain-language explanation
    model_used: str
    language: str


# Language display map
LANGUAGE_NAMES = {
    "en-IN": "English",
    "hi-IN": "Hindi",
    "bn-IN": "Bengali",
    "gu-IN": "Gujarati",
    "kn-IN": "Kannada",
    "ml-IN": "Malayalam",
    "mr-IN": "Marathi",
    "od-IN": "Odia",
    "pa-IN": "Punjabi",
    "ta-IN": "Tamil",
    "te-IN": "Telugu",
}

LANGUAGE_INSTRUCTIONS = {
    "hi-IN": "Respond in simple Hindi (Devanagari script).",
    "bn-IN": "Respond in simple Bengali.",
    "gu-IN": "Respond in simple Gujarati.",
    "kn-IN": "Respond in simple Kannada.",
    "ml-IN": "Respond in simple Malayalam.",
    "mr-IN": "Respond in simple Marathi.",
    "od-IN": "Respond in simple Odia.",
    "pa-IN": "Respond in simple Punjabi (Gurmukhi script).",
    "ta-IN": "Respond in simple Tamil.",
    "te-IN": "Respond in simple Telugu.",
}

# ============================================================
# ROUTE: POST /chat/analyze-impression
# ============================================================
@router.post("/chat/analyze-impression", response_model=ImpressionAnalysisResponse)
async def analyze_impression(req: ImpressionAnalysisRequest):
    """
    Convert the clinical impression + findings into a plain-language
    explanation a patient can easily understand. Supports Indian languages.
    """
    if not req.impression and not req.findings:
        raise HTTPException(status_code=400, detail="Impression or findings required.")

    lang_instruction = LANGUAGE_INSTRUCTIONS.get(req.language, "")
    findings_text = ""
    if req.findings:
        names = [
            f.get("label", str(f)) if isinstance(f, dict) else str(f)
            for f in req.findings[:8]
        ]
        findings_text = "Findings identified:\n" + "\n".join(f"- {n}" for n in names)

    prompt = f"""You are a friendly medical assistant. Explain the following MRI report to a patient in simple, everyday language.

CLINICAL IMPRESSION:
{req.impression or "Not provided"}

{findings_text}

RULES:
- Use simple words. No medical jargon.
- Be calm and reassuring. Never use alarming words.
- Explain what was found, what it means, and what the patient should do next.
- Keep it to 3-5 short paragraphs.
- End with: "Always consult your doctor for personalized advice."
{lang_instruction}

Write the explanation now:"""

    model_used = "rule-based"
    analysis = ""

    if NVIDIA_API_KEY:
        try:
            headers = {
                "Authorization": f"Bearer {NVIDIA_API_KEY}",
                "Content-Type": "application/json",
                "Accept": "application/json",
            }
            payload = {
                "model": NVIDIA_CHAT_MODEL,
                "messages": [{"role": "user", "content": prompt}],
                "temperature": 0.4,
                "top_p": 0.9,
                "max_tokens": 600,
                "stream": False,
            }
            async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
                resp = await client.post(NVIDIA_CHAT_URL, headers=headers, json=payload)
                resp.raise_for_status()
                data = resp.json()
                analysis = data["choices"][0]["message"]["content"].strip()
                model_used = NVIDIA_CHAT_MODEL
        except Exception as e:
            print(f"[ImpressionAnalysis] NVIDIA failed: {e}. Using rule-based fallback.")

    if not analysis:
        # Rule-based fallback
        parts = []
        if req.impression:
            parts.append(
                f"Your MRI report shows: {req.impression}\n\n"
                "This is the doctor's summary of what was seen on the scan."
            )
        if req.findings:
            names = [
                f.get("label", str(f)) if isinstance(f, dict) else str(f)
                for f in req.findings[:5]
            ]
            parts.append(
                "The scan found the following areas of interest: "
                + ", ".join(names)
                + ". Your doctor will explain what each of these means for you."
            )
        parts.append(
            "The most important next step is to share these results with your doctor. "
            "They will guide you on treatment, follow-up tests, or lifestyle changes.\n\n"
            "Always consult your doctor for personalized advice."
        )
        analysis = "\n\n".join(parts)
        model_used = "rule-based"

    return ImpressionAnalysisResponse(
        analysis=analysis,
        model_used=model_used,
        language=req.language,
    )


# ============================================================
# ROUTE: POST /chat/patient
# ============================================================
@router.post("/chat/patient", response_model=ChatResponse)
async def chat_with_patient(req: ChatRequest):
    """
    Answer a patient's question about their MRI findings using AI.
    Fetches cached explain data, builds context, calls NVIDIA NIM.
    """
    if not req.question.strip():
        raise HTTPException(status_code=400, detail="Question cannot be empty.")

    # --- Build patient context from cached explain data ---
    report_context = await _load_patient_context(req.patient_id)

    # Supplement with any inline data the frontend passed
    inline_ctx = _build_inline_context(req)
    if inline_ctx:
        report_context = inline_ctx + "\n\n" + report_context

    model_used = "rule-based"
    reply = ""

    # ── 1. NVIDIA NIM ───────────────────────────────────────
    if NVIDIA_API_KEY:
        try:
            reply = await _call_nvidia(
                patient_data=report_context,
                user_question=req.question,
            )
            model_used = NVIDIA_CHAT_MODEL
        except Exception as e:
            print(f"[PatientChat] NVIDIA failed: {e}. Using rule-based fallback.")

    # ── 2. Rule-based fallback ───────────────────────────────
    if not reply:
        reply = _rule_based_reply(req.question, report_context)
        model_used = "rule-based"

    return ChatResponse(reply=reply, model_used=model_used)


# ============================================================
# NVIDIA NIM call
# ============================================================
async def _call_nvidia(patient_data: str, user_question: str) -> str:
    """
    Fill the prompt template with real patient data and the user's question,
    then send it as a single user-role message so the model follows the
    structured instructions embedded in the template itself.
    """
    filled_prompt = PATIENT_CHAT_SYSTEM_PROMPT_TEMPLATE.format(
        patient_data=patient_data or "No detailed scan data available.",
        user_message=user_question,
    )
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type": "application/json",
        "Accept": "application/json",
    }
    payload = {
        "model": NVIDIA_CHAT_MODEL,
        "messages": [
            {"role": "user", "content": filled_prompt},
        ],
        "temperature": 0.4,
        "top_p": 0.9,
        "max_tokens": 300,   # 2-4 lines is well within 300 tokens
        "stream": False,
    }
    async with httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=10.0)) as client:
        resp = await client.post(NVIDIA_CHAT_URL, headers=headers, json=payload)
        resp.raise_for_status()
        data = resp.json()
        return data["choices"][0]["message"]["content"].strip()


# ============================================================
# Load context from cached explain JSON
# ============================================================
async def _load_patient_context(patient_id: str) -> str:
    """
    Try to find cached explain data by patient_id or file_id.
    Scans all *_explain.json files in DATA_DIR.
    """
    try:
        for explain_file in DATA_DIR.glob("*_explain.json"):
            async with aiofiles.open(explain_file, "r") as f:
                data = json.loads(await f.read())

            # Match by patient_id stored in file or by file_id prefix
            if data.get("patient_id") == patient_id or explain_file.stem.startswith(patient_id):
                parsed = data.get("parsed_report")
                if isinstance(parsed, dict):
                    return _format_report_for_context(parsed)
    except Exception as e:
        print(f"[PatientChat] Context load error: {e}")

    # If no cached explain, try the analyze JSON for basic info
    try:
        for analyze_file in DATA_DIR.glob("*_analysis.json"):
            async with aiofiles.open(analyze_file, "r") as f:
                data = json.loads(await f.read())
            if data.get("patient_id") == patient_id or analyze_file.stem.startswith(patient_id):
                findings = data.get("findings", [])
                if findings:
                    names = [f.get("label", "Unknown") for f in findings[:5]]
                    return f"The patient's scan shows these findings: {', '.join(names)}."
    except Exception:
        pass

    return "No detailed scan report is available yet. Answer based on general medical guidance."


def _format_report_for_context(report: dict) -> str:
    """Convert parsed_report dict into a concise text context string."""
    lines = []
    if report.get("summary"):
        lines.append(f"Summary: {report['summary']}")
    if report.get("severity"):
        lines.append(f"Overall severity: {report['severity']}")
    conditions = report.get("conditions", [])
    if conditions:
        for c in conditions:
            lines.append(f"- {c.get('name', '')}: {c.get('explanation', '')}")
    if report.get("what_it_means"):
        lines.append(f"Daily life impact: {report['what_it_means']}")
    steps = report.get("next_steps", [])
    if steps:
        lines.append("Recommended next steps: " + "; ".join(steps[:3]))
    return "\n".join(lines) if lines else "No detailed findings available."


def _build_inline_context(req: ChatRequest) -> str:
    """Build a context string from fields passed inline by the frontend."""
    parts = []
    if req.risk_level:
        parts.append(f"Risk level: {req.risk_level}")
    if req.symptoms:
        parts.append(f"Symptoms noted: {req.symptoms}")
    if req.findings:
        names = [f.get("label", str(f)) if isinstance(f, dict) else str(f) for f in req.findings[:5]]
        parts.append(f"Key findings: {', '.join(names)}")
    if req.recommendations:
        recs = [str(r) for r in req.recommendations[:3]]
        parts.append(f"Recommendations: {'; '.join(recs)}")
    return "\n".join(parts)


# ============================================================
# Rule-based fallback
# ============================================================
def _rule_based_reply(question: str, context: str) -> str:
    q = question.lower()

    if any(w in q for w in ["serious", "dangerous", "bad", "worried", "scared", "die"]):
        return ("Based on the scan, there are some findings that need medical attention, but it is important not to panic. "
                "Many conditions are very treatable when caught early. "
                "Please book an appointment with your doctor to discuss the results in detail. "
                "⚕️ Please consult your doctor for personalised advice.")

    if any(w in q for w in ["next", "should i do", "steps", "what now"]):
        return ("The most important next step is to share your scan results with your doctor. "
                "They will explain what the findings mean for your specific situation and recommend the best course of action. "
                "Until then, avoid strenuous exercise and keep a note of any new symptoms. "
                "⚕️ Please consult your doctor for personalised advice.")

    if any(w in q for w in ["pain", "hurt", "discomfort", "symptom"]):
        return ("The scan may explain some of the discomfort you are feeling. "
                "Rest when needed and avoid activities that make the pain worse. "
                "Your doctor will advise on suitable pain relief and treatment options after reviewing these results. "
                "⚕️ Please consult your doctor for personalised advice.")

    if any(w in q for w in ["condition", "what is", "explain", "mean"]):
        if "No detailed" not in context:
            return (f"Your scan found some changes in your body. {context[:300]}... "
                    "Your doctor will be able to explain exactly what this means for you. "
                    "⚕️ Please consult your doctor for personalised advice.")
        return ("Your scan has identified some findings that your doctor will review with you. "
                "These are areas in your body that showed up differently on the scan and need further assessment. "
                "⚕️ Please consult your doctor for personalised advice.")

    # Generic fallback
    return ("That's a great question. Your scan report contains some findings your doctor will discuss with you. "
            "It is always best to raise specific concerns directly with your healthcare provider so they can give you "
            "the most accurate and personalised guidance. "
            "⚕️ Please consult your doctor for personalised advice.")
