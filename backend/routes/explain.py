"""
Clinical AI Explainer — /explain route
Converts structured MRI findings into patient-friendly clinical summaries.

AI Engine Priority:
  1. NVIDIA NIM  — nvidia/llama-3.1-nemotron-ultra-253b-v1  (primary, best clinical reasoning)
  2. Google Gemini 1.5 Flash                                  (secondary fallback)
  3. Rule-based generator                                     (offline fallback, no API needed)
"""

import json
import time
import os
import httpx
import aiofiles
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from pathlib import Path
from services.rag_knowledge import get_rag_context

router = APIRouter()
DATA_DIR = Path("data")
DATA_DIR.mkdir(exist_ok=True)

# ============================================================
# API KEYS  (hardcoded + env override)
# ============================================================
NVIDIA_API_KEY = os.getenv(
    "NVIDIA_API_KEY",
    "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"
)
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY", "")

# ============================================================
# NVIDIA NIM CONFIG
# ============================================================
NVIDIA_BASE_URL = "https://integrate.api.nvidia.com/v1"
NVIDIA_CHAT_URL = f"{NVIDIA_BASE_URL}/chat/completions"

# Model hierarchy — best clinical reasoning first
NVIDIA_PRIMARY_MODEL   = "nvidia/llama-3.1-nemotron-ultra-253b-v1"
NVIDIA_FALLBACK_MODEL  = "meta/llama-3.3-70b-instruct"

# Gemini fallback
GEMINI_URL = (
    "https://generativelanguage.googleapis.com/v1beta"
    "/models/gemini-1.5-flash:generateContent"
)

# ============================================================
# PATIENT-FRIENDLY JSON SYSTEM PROMPT
# ============================================================
CLINICAL_SYSTEM_PROMPT = """You are a medical AI assistant.

Your task is to convert clinical findings into a simple, safe, and easy-to-understand explanation for a patient.

IMPORTANT RULES:
- Do NOT use medical jargon
- Do NOT mention probabilities or confidence scores
- Do NOT use alarming words like "fatal", "critical"
- Use calm and reassuring tone
- Use simple English (understandable by non-medical person)

OUTPUT FORMAT (STRICT JSON — no extra text, no markdown, no code fences):

{
  "summary": "Short 2-3 line explanation in simple language",
  "conditions": [
    {
      "name": "Simple name for the condition",
      "explanation": "Explain in 1 line what it means in easy language"
    }
  ],
  "what_it_means": "What this means for daily life",
  "next_steps": [
    "Action 1",
    "Action 2",
    "Action 3"
  ],
  "severity": "Low | Medium | Needs Attention"
}

Rules for severity field:
- Use "Low" only if all findings are mild and unlikely to affect daily life
- Use "Medium" if findings may cause some discomfort but are manageable
- Use "Needs Attention" if the patient should see a doctor soon

Do NOT output anything other than valid JSON."""


# ============================================================
# REQUEST MODEL
# ============================================================
class ExplainRequest(BaseModel):
    file_id: str
    scan_type: str = "spine"
    findings: list       # Array of finding objects from VISTA-3D
    language: str = "en-IN"


# ============================================================
# ROUTE: POST /explain
# ============================================================
@router.post("/explain")
async def explain_findings(req: ExplainRequest):
    """
    Generate a patient-friendly AI clinical explanation of MRI findings.
    Uses: NVIDIA NIM (primary) → Gemini (fallback) → Rule-based (offline fallback).
    """
    if not req.findings:
        raise HTTPException(status_code=400, detail="No findings provided.")

    # Build RAG context + user prompt
    rag_context  = get_rag_context(req.scan_type, req.findings)
    findings_json = json.dumps(req.findings, indent=2)

    # Build list of finding names for the prompt
    finding_names = [f.get("label", "Unknown Finding") for f in req.findings]
    finding_names_str = "\n".join(f"- {name}" for name in finding_names)

    user_prompt = f"""INPUT FINDINGS for a {req.scan_type.upper()} MRI scan:
{finding_names_str}

Additional medical context (use to improve your explanations):
{rag_context}

Remember: Output ONLY valid JSON. No markdown, no extra text."""

    model_used  = "rule-based"
    explanation = ""

    # ── 1. NVIDIA NIM (primary) ──────────────────────────────
    if NVIDIA_API_KEY:
        try:
            explanation, model_used = await _call_nvidia(user_prompt, NVIDIA_PRIMARY_MODEL)
            print(f"[NVIDIA NIM] ✅ Used model: {model_used}")
        except Exception as e1:
            print(f"[NVIDIA NIM] ⚠️  Primary model failed ({e1}), trying fallback model…")
            try:
                explanation, model_used = await _call_nvidia(user_prompt, NVIDIA_FALLBACK_MODEL)
                print(f"[NVIDIA NIM] ✅ Fallback model succeeded: {model_used}")
            except Exception as e2:
                print(f"[NVIDIA NIM] ❌ Both models failed ({e2}). Trying Gemini…")

    # ── 2. Gemini (secondary fallback) ──────────────────────
    if not explanation and GEMINI_API_KEY:
        try:
            explanation = await _call_gemini(user_prompt)
            model_used  = "gemini-1.5-flash"
            print("[Gemini] ✅ Fallback succeeded.")
        except Exception as e:
            print(f"[Gemini] ❌ Failed ({e}). Using rule-based generator.")

    # ── 3. Rule-based (offline fallback) ────────────────────
    if not explanation:
        explanation = _rule_based_explain(req.scan_type, req.findings)
        model_used  = "rule-based"
        print("[Rule-based] ✅ Offline generator used.")

    # Try to parse AI output as JSON; fall back gracefully
    parsed_report = None
    if explanation:
        # Strip markdown code fences if present
        clean = explanation.strip()
        if clean.startswith("```"):
            clean = clean.split("\n", 1)[-1].rsplit("```", 1)[0].strip()
        try:
            parsed_report = json.loads(clean)
        except Exception:
            parsed_report = None

    # If AI output is not valid JSON (or AI failed), use rule-based JSON
    if not parsed_report:
        parsed_report = _rule_based_explain_json(req.scan_type, req.findings)
        if not explanation:
            model_used = "rule-based"

    # Cache result
    explain_path = DATA_DIR / f"{req.file_id}_explain.json"
    async with aiofiles.open(explain_path, "w") as f:
        await f.write(json.dumps({
            "file_id":        req.file_id,
            "scan_type":      req.scan_type,
            "generated_at":   time.time(),
            "explanation":    json.dumps(parsed_report),
            "parsed_report":  parsed_report,
            "model_used":     model_used,
            "findings_count": len(req.findings),
        }, indent=2))

    return {
        "file_id":       req.file_id,
        "scan_type":     req.scan_type,
        "explanation":   json.dumps(parsed_report),
        "parsed_report": parsed_report,
        "model_used":    model_used,
        "generated_at":  time.time(),
    }


# ============================================================
# GET cached explanation
# ============================================================
@router.get("/explain/{file_id}")
async def get_explanation(file_id: str):
    explain_path = DATA_DIR / f"{file_id}_explain.json"
    if not explain_path.exists():
        raise HTTPException(
            status_code=404,
            detail="No explanation found. POST to /explain first."
        )
    async with aiofiles.open(explain_path, "r") as f:
        return json.loads(await f.read())


# ============================================================
# NVIDIA NIM API Call  (OpenAI-compatible)
# ============================================================
async def _call_nvidia(user_prompt: str, model: str) -> tuple[str, str]:
    """
    Call NVIDIA NIM via OpenAI-compatible chat completions endpoint.
    Returns (generated_text, model_name).
    """
    headers = {
        "Authorization": f"Bearer {NVIDIA_API_KEY}",
        "Content-Type":  "application/json",
        "Accept":        "application/json",
    }
    payload = {
        "model": model,
        "messages": [
            {
                "role":    "system",
                "content": CLINICAL_SYSTEM_PROMPT,
            },
            {
                "role":    "user",
                "content": user_prompt,
            },
        ],
        "temperature": 0.2,      # Low temp for clinical precision
        "top_p":       0.85,
        "max_tokens":  3000,
        "stream":      False,
    }

    async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=10.0)) as client:
        resp = await client.post(NVIDIA_CHAT_URL, headers=headers, json=payload)
        resp.raise_for_status()
        data  = resp.json()
        text  = data["choices"][0]["message"]["content"]
        model_out = data.get("model", model)
        return text, model_out


# ============================================================
# Gemini API Call  (secondary fallback)
# ============================================================
async def _call_gemini(user_prompt: str) -> str:
    payload = {
        "system_instruction": {"parts": [{"text": CLINICAL_SYSTEM_PROMPT}]},
        "contents":           [{"parts": [{"text": user_prompt}]}],
        "generationConfig": {
            "temperature":    0.2,
            "maxOutputTokens": 3000,
            "topP":           0.85,
        },
        "safetySettings": [
            {"category": "HARM_CATEGORY_DANGEROUS_CONTENT", "threshold": "BLOCK_NONE"},
        ],
    }
    async with httpx.AsyncClient(timeout=30.0) as client:
        resp = await client.post(
            f"{GEMINI_URL}?key={GEMINI_API_KEY}",
            json=payload,
        )
        resp.raise_for_status()
        data = resp.json()
        return data["candidates"][0]["content"]["parts"][0]["text"]


# ============================================================
# Rule-based fallback — produces the same JSON structure
# ============================================================
def _rule_based_explain_json(scan_type: str, findings: list) -> dict:
    """Generate a patient-friendly JSON report without any API call."""
    severity_rank = {"critical": 4, "severe": 3, "moderate": 2, "mild": 1}
    highest_rank = max((severity_rank.get(f.get("severity", "mild"), 1) for f in findings), default=1)

    if highest_rank >= 3:
        severity_label = "Needs Attention"
    elif highest_rank == 2:
        severity_label = "Medium"
    else:
        severity_label = "Low"

    # Simple name map for common findings
    name_simplify = {
        "L4-L5 Disc Herniation":       "Slipped disc in lower back",
        "Lumbar Spinal Stenosis":       "Narrowing of spine space",
        "Schmorl Nodes":               "Small indentations in spinal bones",
        "Medial Meniscus Tear":         "Torn cartilage in knee",
        "ACL Partial Tear":            "Partial ligament tear in knee",
        "Joint Effusion":              "Fluid buildup in knee joint",
        "Left Temporal Lobe Glioma":   "Abnormal area in brain",
        "Periventricular White Matter Changes": "Small changes in brain tissue",
        "Mild Cerebral Atrophy":       "Slight shrinkage in brain size",
        "Hepatic Cyst":                "Fluid-filled sac in liver",
        "Splenic Lesion — Hemangioma": "Benign growth in spleen",
        "Mild Ascites":               "Small amount of fluid in belly",
        "Intervertebral Disc Abnormality": "Worn disc between spine bones",
        "Spinal Cord Signal Alteration":   "Change in spinal cord appearance",
        "Cerebral Signal Abnormality":     "Unusual area spotted in brain",
    }

    explain_map = {
        "L4-L5 Disc Herniation":       "A cushion between your lower back bones is slightly pushed out of place",
        "Lumbar Spinal Stenosis":       "The space where your nerves run in your lower back has become a bit tight",
        "Schmorl Nodes":               "Tiny dents where the disc material has pressed into the bone — usually causes no problems",
        "Medial Meniscus Tear":         "A rubbery pad inside your knee that helps with movement has a small tear",
        "ACL Partial Tear":            "A strong band in your knee that holds the joint together is partially torn",
        "Joint Effusion":              "Your knee joint has some extra fluid, which may cause swelling or stiffness",
        "Left Temporal Lobe Glioma":   "An unusual area was spotted in part of your brain that needs further review",
        "Periventricular White Matter Changes": "Small areas of change in brain tissue — can be a normal aging finding",
        "Mild Cerebral Atrophy":       "A slight reduction in brain size — often a normal part of aging",
        "Hepatic Cyst":                "A harmless sac filled with fluid in your liver — very common and usually fine",
        "Splenic Lesion — Hemangioma": "A harmless cluster of blood vessels in your spleen, likely present from birth",
        "Mild Ascites":               "A small amount of extra fluid in your belly area",
        "Intervertebral Disc Abnormality": "A cushion between your spine bones shows signs of wear",
        "Spinal Cord Signal Alteration":   "An unusual appearance in your spinal cord area that should be checked",
        "Cerebral Signal Abnormality":     "An unusual area spotted in brain tissue that needs medical review",
    }

    next_steps_map = {
        "Low": [
            "Schedule a routine check-up with your doctor to review these findings",
            "Ask about gentle exercises or physiotherapy to keep your body comfortable",
            "Note any new or worsening symptoms and share them with your doctor",
            "Follow up with imaging in 6–12 months if your doctor recommends it",
        ],
        "Medium": [
            "Book an appointment with your doctor within the next 1–2 weeks",
            "Ask about physiotherapy — it can help manage discomfort without surgery",
            "Avoid heavy lifting or strenuous activity until you have been reviewed",
            "Keep a note of your symptoms — when they happen and what makes them better or worse",
        ],
        "Needs Attention": [
            "Contact your doctor as soon as possible to discuss these findings",
            "Ask for a referral to a specialist if your doctor recommends one",
            "Avoid strenuous physical activities until cleared by your doctor",
            "If you experience sudden severe pain or weakness, seek care immediately",
        ],
    }

    daily_life_map = {
        "spine": "You may feel some back or leg discomfort. Rest when needed, avoid heavy lifting, and gentle walking is usually safe and helpful.",
        "brain": "These findings may not cause any symptoms at all. Your doctor will advise whether any follow-up is needed.",
        "knee": "Daily activities like walking should be manageable, but you may need to avoid running or high-impact exercise until reviewed.",
        "abdomen": "Most people with these findings have no symptoms. Your doctor will guide you on any dietary or lifestyle changes needed.",
    }

    summary_map = {
        "Low":             "Your scan shows some minor changes in your body. These are quite common and can be managed easily with proper care.",
        "Medium":          "Your scan has found a few changes worth looking into. They are not an emergency, but a visit to your doctor soon would be helpful.",
        "Needs Attention": "Your scan shows some changes that your doctor should review. Please make an appointment soon so they can advise you on the best next steps.",
    }

    conditions = []
    for f in findings:
        label = f.get("label", "Unknown Finding")
        conditions.append({
            "name":        name_simplify.get(label, label),
            "explanation": explain_map.get(label, "An area was identified that your doctor will review with you."),
        })

    return {
        "summary":       summary_map[severity_label],
        "conditions":    conditions,
        "what_it_means": daily_life_map.get(scan_type, "Your doctor will explain how these findings may affect your daily routine."),
        "next_steps":    next_steps_map[severity_label],
        "severity":      severity_label,
    }


# ============================================================
# Legacy markdown rule-based (kept for reference)
# ============================================================
def _rule_based_explain(scan_type: str, findings: list) -> str:
    severity_counts: dict[str, int] = {}
    for f in findings:
        sev = f.get("severity", "mild")
        severity_counts[sev] = severity_counts.get(sev, 0) + 1

    highest_sev = "mild"
    for sev in ["critical", "severe", "moderate", "mild"]:
        if sev in severity_counts:
            highest_sev = sev
            break

    urgency_line = {
        "critical": "⚠️ **One or more findings require urgent medical attention.**",
        "severe":   "⚠️ **Some findings are significant and need prompt specialist review.**",
        "moderate": "📌 Findings are notable and warrant medical consultation.",
        "mild":     "✅ Findings are generally mild and manageable with conservative care.",
    }.get(highest_sev, "")

    output = f"""### 🔍 Summary
Your {scan_type.capitalize()} MRI has been analysed by the VISTA-3D AI system and \
**{len(findings)} finding(s)** have been identified. {urgency_line} \
This report is designed to help you understand what was found — please discuss these \
results with your doctor before making any medical decisions.

"""

    output += "### 🫁 Key Findings Explained\n\n"

    sev_emoji = {"critical": "🔴", "severe": "🟠", "moderate": "🟡", "mild": "🟢"}
    sev_plain = {
        "critical": "This is a **critical finding** that requires urgent medical attention. "
                    "It indicates a significant structural problem that may need immediate intervention.",
        "severe":   "This is a **severe finding**, meaning it is causing or likely to cause "
                    "significant symptoms. Prompt specialist consultation is strongly advised.",
        "moderate": "This is a **moderate finding** — notable and warrants medical attention, "
                    "but not immediately life-threatening. Consultation within 1-2 weeks is advised.",
        "mild":     "This is a **mild finding**. While present, it has limited impact on surrounding "
                    "structures and is often manageable with conservative treatment.",
    }
    urgency_plain = {
        "critical": "**Yes — urgent.** Seek specialist care immediately.",
        "severe":   "**Yes — prompt.** Arrange specialist review within a few days.",
        "moderate": "**Moderate priority.** See your doctor within 1-2 weeks.",
        "mild":     "**Routine.** Discuss at your next scheduled appointment.",
    }

    symptom_map = {
        "spine":   ["back pain", "leg pain or sciatica", "numbness or tingling in the limbs", "muscle weakness"],
        "brain":   ["headaches", "memory changes", "visual disturbances", "coordination difficulties"],
        "knee":    ["knee pain", "swelling or stiffness", "locking or clicking sensations", "instability when walking"],
        "abdomen": ["abdominal discomfort", "changes in appetite or digestion", "bloating or pressure"],
    }
    generic_symptoms = symptom_map.get(scan_type, ["localised pain", "discomfort", "functional limitation"])

    for i, finding in enumerate(findings, 1):
        label       = finding.get("label", "Unnamed Finding")
        location    = finding.get("location", "Location not specified")
        description = finding.get("description", "")
        severity    = finding.get("severity", "mild")
        confidence  = finding.get("confidence", 0.0)
        size        = finding.get("size_mm")
        size_str    = (
            f"{size[0]:.1f} × {size[1]:.1f} × {size[2]:.1f} mm"
            if size else "Diffuse / not measurable"
        )

        emoji = sev_emoji.get(severity, "⚪")
        output += f"#### {emoji} Finding {i}: {label}\n\n"
        output += (
            f"**What is it?** {description}. In everyday terms — the MRI has detected a change "
            f"at this location that has been flagged by the AI system for clinical review.\n\n"
        )
        output += f"**Where exactly?** {location}\n\n"
        output += f"**Size:** {size_str} | **AI Confidence:** {confidence * 100:.0f}%\n\n"
        output += f"**Severity — what \"{severity}\" means for you:** {sev_plain.get(severity, '')}\n\n"
        output += (
            f"**Symptoms you may feel:** {', '.join(generic_symptoms[:3])}. "
            f"However, some people with this finding experience no symptoms at all.\n\n"
        )
        output += f"**Is this urgent?** {urgency_plain.get(severity, 'Discuss with your doctor.')}\n\n"
        output += "---\n\n"

    output += f"""### 💬 What This Means For You
Based on the findings identified in your {scan_type} MRI, you may be experiencing some \
discomfort or functional limitation. It is important to understand that:

- **Not all MRI findings cause symptoms.** MRI is an extremely sensitive tool and can detect \
changes that are not causing any problems.
- **Findings don't always mean something is wrong.** Some are age-related or incidental \
(found by chance, unrelated to your symptoms).
- **Early awareness is beneficial.** Knowing about these findings allows your doctor to \
monitor, manage, or treat them appropriately before they progress.

"""

    output += "### ⚠️ When To Worry — Red Flags\n\n"
    output += "**Go to Emergency immediately if you develop any of the following:**\n\n"

    emergency_flags: dict[str, list[str]] = {
        "spine": [
            "Sudden loss of bladder or bowel control",
            "Rapid progressive weakness in both legs",
            "Numbness in the groin, inner thighs, or buttocks (saddle anaesthesia)",
            "Severe, sudden worsening of back pain unlike anything you've felt before",
            "Fever with back pain (may indicate infection)",
        ],
        "brain": [
            "Sudden severe headache — 'thunderclap' (worst of your life)",
            "New onset seizures or loss of consciousness",
            "Sudden weakness, speech difficulty, or vision loss",
            "Rapid confusion or significant personality/behaviour change",
        ],
        "knee": [
            "Complete inability to move or straighten the knee (locking)",
            "Rapid, tense swelling with inability to bear weight",
            "Signs of infection: fever, extreme warmth, redness around the joint",
        ],
        "abdomen": [
            "Sudden, severe, rigid abdominal pain",
            "Signs of internal bleeding: dizziness, rapid heartbeat, pallor",
            "High fever with abdominal pain and vomiting",
        ],
    }
    flags = emergency_flags.get(
        scan_type,
        ["Sudden severe pain", "Rapid neurological change", "Loss of function"]
    )
    for flag in flags:
        output += f"- 🚨 {flag}\n"

    output += "\n### 📋 Suggested Next Steps\n\n"

    steps: dict[str, list[str]] = {
        "critical": [
            "1. **Immediately** contact your referring physician or attend the Emergency Department.",
            "2. Bring this report and your MRI images on a CD or digital copy.",
            "3. Do not drive yourself — ask someone to accompany you.",
            "4. Do not delay; same-day specialist review is strongly advised.",
        ],
        "severe": [
            "1. Contact your doctor **this week** to discuss these findings urgently.",
            "2. Ask for a referral to the appropriate specialist "
               "(e.g., neurosurgeon, orthopaedic surgeon, neurologist).",
            "3. Avoid strenuous physical activities until you have been reviewed.",
            "4. Keep a symptom diary to share with your doctor.",
        ],
        "moderate": [
            "1. Schedule an appointment with your GP or specialist **within 1-2 weeks**.",
            "2. Ask about physiotherapy as a first-line, non-surgical treatment option.",
            "3. Keep a symptom diary — note what worsens or relieves your symptoms.",
            "4. Focus on posture, ergonomics (especially if desk-based work), and gentle activity.",
            "5. Avoid high-impact exercise until reviewed.",
        ],
        "mild": [
            "1. Schedule a routine appointment with your GP to review the findings.",
            "2. Consider a physiotherapy referral for symptom management and prevention.",
            "3. Focus on lifestyle: regular low-impact exercise (walking, swimming), "
               "healthy weight, and good posture.",
            "4. Follow-up imaging in 6-12 months if recommended by your doctor.",
            "5. Return if symptoms worsen or new symptoms appear.",
        ],
    }
    for step in steps.get(highest_sev, steps["mild"]):
        output += f"- {step}\n"

    output += f"""
### ⚕️ Disclaimer
This report was generated by the **ClarityScan AI system** (NVIDIA NIM / VISTA-3D) and is \
intended for informational purposes only. It does **not** constitute a medical diagnosis and \
must not replace the opinion of a qualified radiologist or clinician. Always consult your \
doctor before making any clinical decisions. In a medical emergency, call emergency services immediately.
"""
    return output
