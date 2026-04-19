"""
Clinical RAG Knowledge Base for MRI Finding Interpretation
Contains medical context, severity definitions, symptom correlations,
and clinical guidelines used to generate patient-friendly explanations.
"""

# ============================================================
# SEVERITY INTERPRETATION GUIDE
# ============================================================
SEVERITY_CONTEXT = {
    "mild": {
        "clinical_meaning": "The finding is present but has a limited impact on surrounding structures. "
                            "Often manageable with conservative treatment (physiotherapy, lifestyle changes, pain management).",
        "urgency": "Non-urgent. Schedule a follow-up within 4-8 weeks.",
        "prognosis": "Generally favorable. Many mild findings improve with proper care.",
    },
    "moderate": {
        "clinical_meaning": "The finding is significant and may be causing or will likely cause symptoms. "
                            "Usually warrants medical attention and possibly targeted intervention.",
        "urgency": "Prompt medical consultation within 1-2 weeks is advised.",
        "prognosis": "Variable. May require intervention. Early treatment improves outcomes.",
    },
    "severe": {
        "clinical_meaning": "The finding is causing substantial structural compromise and likely significant symptoms. "
                            "Often requires active management, specialist referral, or surgical consultation.",
        "urgency": "Urgent. See a specialist within a few days.",
        "prognosis": "Requires active management. Delayed treatment may worsen outcomes.",
    },
    "critical": {
        "clinical_meaning": "This finding poses a serious risk and may require immediate intervention. "
                            "Structural integrity is significantly compromised.",
        "urgency": "URGENT. Seek specialist opinion immediately.",
        "prognosis": "Guarded without intervention. Immediate medical attention strongly advised.",
    },
}

# ============================================================
# SPINE FINDING KNOWLEDGE BASE
# ============================================================
SPINE_KNOWLEDGE = {
    "disc herniation": {
        "simple_explanation": "A disc herniation (also called a 'slipped disc') means that the soft, "
                              "jelly-like cushion between your spinal bones has pushed out of its normal position. "
                              "This can press against nearby nerves.",
        "typical_symptoms": [
            "Lower back pain that may radiate down one or both legs (sciatica)",
            "Numbness or tingling in the legs or feet",
            "Weakness in leg muscles",
            "Pain worsening with sitting, bending, or coughing",
        ],
        "red_flags": [
            "Sudden loss of bladder or bowel control (seek emergency care immediately)",
            "Progressive weakness in both legs",
            "Saddle anesthesia (numbness in the groin/buttock area)",
        ],
        "management": [
            "Physiotherapy and core strengthening exercises",
            "Pain management (NSAIDs, muscle relaxants as prescribed)",
            "Posture correction and ergonomic adjustments",
            "Epidural steroid injections in refractory cases",
            "Surgery only if conservative measures fail or neurological deficits progress",
        ],
        "guideline": "NICE CG59 / North American Spine Society (NASS) Guidelines for Lumbar Disc Herniation",
    },
    "spinal stenosis": {
        "simple_explanation": "Spinal stenosis means the canal inside your spine (through which nerves travel) "
                              "has become narrower than normal. This crowding can press on the spinal cord or nerve roots.",
        "typical_symptoms": [
            "Pain, cramping, or weakness in the legs when walking or standing",
            "Relief of symptoms when sitting or leaning forward",
            "Numbness or tingling in legs",
            "Balance difficulties in severe cases",
        ],
        "red_flags": [
            "Rapidly progressive weakness",
            "Urinary or fecal incontinence",
            "Severe gait instability",
        ],
        "management": [
            "Physiotherapy focusing on flexion-based exercises",
            "Activity modification",
            "Epidural corticosteroid injections for symptom relief",
            "Surgical decompression (laminectomy) in severe or progressive cases",
        ],
        "guideline": "NASS Clinical Guidelines for Diagnosis and Treatment of Lumbar Spinal Stenosis",
    },
    "schmorl nodes": {
        "simple_explanation": "Schmorl nodes are small pockets where the disc material has pushed up or down "
                              "into the adjacent vertebral bone. They are very common incidental findings and "
                              "are often present from childhood or adolescence.",
        "typical_symptoms": [
            "Usually asymptomatic (no symptoms)",
            "Occasional mid-back or thoracic ache",
            "Rarely associated with localized tenderness",
        ],
        "red_flags": [],
        "management": [
            "Usually no treatment required",
            "Reassurance that this is a common, usually harmless finding",
            "Pain management if symptomatic",
        ],
        "guideline": "Standard radiology reference: Schmorl & Junghanns (1971); confirmed benign incidental finding.",
    },
    "disc degeneration": {
        "simple_explanation": "Disc degeneration means the cushioning discs between your vertebrae have "
                              "lost some of their water content and height over time. Think of it like a "
                              "sponge drying out — it becomes less effective at absorbing shock.",
        "typical_symptoms": [
            "Chronic, dull lower back ache",
            "Stiffness, especially in the morning",
            "Pain that worsens with prolonged sitting or standing",
        ],
        "red_flags": [],
        "management": [
            "Physiotherapy, core strengthening, flexibility exercises",
            "Weight management",
            "Pain medication as needed",
            "Heat/cold therapy for symptom relief",
        ],
        "guideline": "ACP Clinical Practice Guideline — Noninvasive Treatments for Acute/Subacute/Chronic Low Back Pain",
    },
    "spondylolisthesis": {
        "simple_explanation": "Spondylolisthesis is when one vertebra slips forward over the one below it. "
                              "Depending on degree, it can narrow the spinal canal and compress nerve roots.",
        "typical_symptoms": [
            "Lower back pain, worse with activity",
            "Buttock pain, leg pain (sciatica)",
            "Hamstring tightness",
            "Instability sensation in the back",
        ],
        "red_flags": [
            "Quickly worsening neurological deficits",
            "Bladder or bowel dysfunction",
        ],
        "management": [
            "Bracing in some cases",
            "Physical therapy",
            "Activity modification",
            "Surgical stabilization (spinal fusion) for high-grade slips or neurological compromise",
        ],
        "guideline": "NASS Guidelines for Degenerative Lumbar Spondylolisthesis",
    },
}

# ============================================================
# BRAIN FINDING KNOWLEDGE BASE
# ============================================================
BRAIN_KNOWLEDGE = {
    "glioma": {
        "simple_explanation": "A glioma is a type of tumor that starts in the glial cells of the brain. "
                              "These cells support and protect neurons. The appearance on MRI shows an "
                              "abnormal area that can vary in size and impact on surrounding brain tissue.",
        "typical_symptoms": [
            "Headaches (often worse in the morning)",
            "Seizures",
            "Memory or cognitive changes",
            "Weakness or numbness depending on location",
        ],
        "red_flags": [
            "New onset seizures",
            "Rapid onset of neurological deficits",
            "Severe, progressive headaches",
        ],
        "management": [
            "Urgent neurosurgical consultation",
            "Further imaging (MRI with contrast, MR spectroscopy)",
            "Tissue biopsy for definitive characterization",
            "Treatment depends on grade: surgery, radiotherapy, chemotherapy",
        ],
        "guideline": "ESMO / NCCN Clinical Practice Guidelines in Oncology for CNS Tumors",
    },
    "white matter changes": {
        "simple_explanation": "White matter changes (also called leukoaraiosis) are small areas in the brain "
                              "where the white matter — the brain's communication pathways — shows signal "
                              "changes on MRI. They are commonly associated with aging, small vessel disease, "
                              "high blood pressure, or migraine.",
        "typical_symptoms": [
            "Often asymptomatic",
            "Mild memory slowness",
            "Subtle balance or gait issues in extensive disease",
        ],
        "red_flags": [
            "Rapidly increasing number of lesions on follow-up imaging",
            "Associated with stroke symptoms (sudden weakness, speech difficulty)",
        ],
        "management": [
            "Blood pressure control is key",
            "Cholesterol management",
            "Diabetes control if relevant",
            "Lifestyle changes: exercise, diet, smoking cessation",
        ],
        "guideline": "ESC/AHA Cardiovascular Risk Factor Management Guidelines",
    },
    "cerebral atrophy": {
        "simple_explanation": "Cerebral atrophy means the brain has lost some volume compared to expected "
                              "for the patient's age. A small degree of atrophy is normal with aging. "
                              "More significant atrophy can be associated with cognitive decline.",
        "typical_symptoms": [
            "Often none in mild cases",
            "Memory difficulty",
            "Slower processing",
            "Mood changes",
        ],
        "red_flags": [
            "Rapid cognitive decline",
            "Behavioral changes",
            "Loss of independence",
        ],
        "management": [
            "Cognitive assessment / neuropsychological testing",
            "Cardiovascular risk optimization",
            "Mental and physical activity",
            "Neurology consultation if progressive",
        ],
        "guideline": "National Institute on Aging / Alzheimer's Association Diagnostic Criteria",
    },
}

# ============================================================
# KNEE FINDING KNOWLEDGE BASE
# ============================================================
KNEE_KNOWLEDGE = {
    "meniscus tear": {
        "simple_explanation": "The meniscus is a C-shaped cartilage pad that acts as a shock absorber in your knee. "
                              "A tear in this structure can affect knee stability and cause pain.",
        "typical_symptoms": [
            "Pain along the inner or outer joint line",
            "Swelling within 24–48 hours of injury",
            "Locking or clicking sensation in the knee",
            "Difficulty fully straightening or bending the knee",
        ],
        "red_flags": [
            "Locked knee (cannot straighten at all) — needs urgent orthopaedic review",
            "Rapid, tense swelling following injury",
        ],
        "management": [
            "REST, ICE, COMPRESSION, ELEVATION (RICE) initially",
            "Physiotherapy for muscle strengthening",
            "Arthroscopic surgery (meniscectomy or repair) in refractory cases",
        ],
        "guideline": "NICE Pathway for Knee Pain / American Academy of Orthopaedic Surgeons (AAOS) Guidelines",
    },
}

# ============================================================
# GENERAL CLINICAL GUIDELINES
# ============================================================
GENERAL_GUIDELINES = """
- All MRI findings must be clinically correlated by a qualified physician or specialist.
- AI-assisted radiology reports are supplementary tools, not standalone diagnoses.
- Patients should not alter medications or treatment plans based solely on imaging findings.
- A radiologist's report is the medically and legally authoritative interpretation.
- Emergency red flags (sudden neurological deficits, loss of bladder/bowel control, chest pain, severe headache) 
  require immediate Emergency Department evaluation regardless of imaging findings.
"""

def get_rag_context(scan_type: str, findings: list) -> str:
    """Build a RAG context string from findings and knowledge base."""
    context_parts = ["=== RETRIEVED MEDICAL KNOWLEDGE (RAG) ===\n"]

    # Severity guide
    context_parts.append("--- Severity Interpretation Guide ---")
    for sev, info in SEVERITY_CONTEXT.items():
        context_parts.append(
            f"[{sev.upper()}]: {info['clinical_meaning']} Urgency: {info['urgency']}"
        )

    # Scan-specific knowledge
    if scan_type == "spine":
        kb = SPINE_KNOWLEDGE
    elif scan_type == "brain":
        kb = BRAIN_KNOWLEDGE
    elif scan_type == "knee":
        kb = KNEE_KNOWLEDGE
    else:
        kb = {}

    context_parts.append(f"\n--- {scan_type.capitalize()} MRI Knowledge Base ---")
    for key, info in kb.items():
        context_parts.append(
            f"\n[{key.upper()}]\n"
            f"Simple Explanation: {info['simple_explanation']}\n"
            f"Symptoms: {', '.join(info['typical_symptoms'][:3])}\n"
            f"Red Flags: {', '.join(info['red_flags'][:2]) if info['red_flags'] else 'None identified'}\n"
            f"Management: {'; '.join(info['management'][:3])}"
        )

    context_parts.append(f"\n--- General Clinical Guidelines ---\n{GENERAL_GUIDELINES}")

    return "\n".join(context_parts)
