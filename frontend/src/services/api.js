const BASE = ''  // uses Vite proxy

export async function uploadScan(file) {
  const form = new FormData()
  form.append('file', file)
  const res = await fetch(`${BASE}/upload`, { method: 'POST', body: form })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Upload failed')
  }
  return res.json()
}

export async function analyzeScan(fileId, scanType = 'brain') {
  const res = await fetch(`${BASE}/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ file_id: fileId, scan_type: scanType }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Analysis failed')
  }
  return res.json()
}

export async function getReport(fileId) {
  const res = await fetch(`${BASE}/report/${fileId}`)
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Report not found')
  }
  return res.json()
}

export async function getStudies() {
  const res = await fetch(`${BASE}/studies`)
  if (!res.ok) throw new Error('Failed to fetch studies')
  return res.json()
}

export function getScanImageUrl(fileId, ext) {
  return `${BASE}/uploads/${fileId}${ext}`
}

/**
 * Generate a patient-friendly AI clinical explanation of MRI findings.
 * Uses clinical system prompt + RAG medical knowledge on the backend.
 *
 * @param {string} fileId
 * @param {string} scanType
 * @param {Array}  findings  — array of finding objects from VISTA-3D
 * @returns {Promise<{explanation: string, generated_at: number}>}
 */
export async function explainFindings(fileId, scanType, findings) {
  const res = await fetch(`${BASE}/explain`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      file_id: fileId,
      scan_type: scanType,
      findings,
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Explanation generation failed')
  }
  return res.json()
}

/**
 * Fetch a cached explanation for a file.
 */
export async function getCachedExplanation(fileId) {
  const res = await fetch(`${BASE}/explain/${fileId}`)
  if (!res.ok) return null
  return res.json()
}

/**
 * Send a patient chat message to the AI chatbot.
 * @param {string} patientId
 * @param {string} question
 * @param {object} context  — optional extra fields: risk_level, symptoms, findings, recommendations
 * @returns {Promise<{reply: string, model_used: string}>}
 */
export async function chatWithPatient(patientId, question, context = {}) {
  const res = await fetch(`${BASE}/chat/patient`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      patient_id: patientId,
      question,
      risk_level: context.risk_level || '',
      symptoms: context.symptoms || '',
      findings: context.findings || [],
      recommendations: context.recommendations || [],
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Chat request failed')
  }
  return res.json()
}

/**
 * Analyze MRI impression + findings in plain language using NVIDIA NIM.
 * @param {string} impression   - Raw clinical impression text
 * @param {Array}  findings     - Array of finding objects
 * @param {string} scanType     - Scan type e.g. 'brain', 'spine'
 * @param {string} language     - Language code e.g. 'hi-IN', 'en-IN'
 * @returns {Promise<{analysis: string, model_used: string, language: string}>}
 */
export async function analyzeImpression(impression, findings = [], scanType = 'spine', language = 'en-IN') {
  const res = await fetch(`${BASE}/chat/analyze-impression`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ impression, findings, scan_type: scanType, language }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || 'Impression analysis failed')
  }
  return res.json()
}

/**
 * Sarvam AI Text-to-Speech — converts analysis text to audio Blob.
 * @param {string} text         - Text to convert to speech
 * @param {string} languageCode - e.g. 'hi-IN', 'en-IN'
 * @param {string} speakerName  - Speaker voice name (see SARVAM_VOICES)
 * @returns {Promise<Blob>}     - Audio blob (wav)
 */
export async function sarvamTTS(text, languageCode = 'en-IN', speakerName = 'meera') {
  const SARVAM_API_KEY = 'sk_csuvdvjh_AajzqkSula4EvCHxVEcQteKs'
  const res = await fetch('https://api.sarvam.ai/text-to-speech', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'api-subscription-key': SARVAM_API_KEY,
    },
    body: JSON.stringify({
      inputs: [text.slice(0, 500)],   // Sarvam limit per chunk
      target_language_code: languageCode,
      speaker: speakerName,
      pitch: 0,
      pace: 1.0,
      loudness: 1.5,
      speech_sample_rate: 22050,
      enable_preprocessing: true,
      model: 'bulbul:v1',
    }),
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.message || 'TTS failed')
  }
  const data = await res.json()
  // Sarvam returns base64 audio in data[0]
  const base64 = data.audios?.[0]
  if (!base64) throw new Error('No audio returned from Sarvam TTS')
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  return new Blob([bytes], { type: 'audio/wav' })
}

