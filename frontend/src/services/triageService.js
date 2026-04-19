/**
 * Triage Service — API calls for Emergency Triage module
 * Communicates with backend /triage/* endpoints
 */

const BASE_URL = 'http://localhost:8000'

/**
 * Assess a patient and get triage result
 * @param {Object} patientData - Patient intake data
 * @returns {Promise<Object>} - Triage response with level, score, condition, etc.
 */
export async function assessPatient(patientData) {
  const response = await fetch(`${BASE_URL}/triage/assess`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(patientData),
  })

  if (!response.ok) {
    const err = await response.json().catch(() => ({}))
    throw new Error(err.detail || `Assessment failed: ${response.status}`)
  }

  return response.json()
}

/**
 * Fetch all patients in the triage queue
 * @returns {Promise<Array>} - Array of patient records sorted by severity
 */
export async function getPatients() {
  const response = await fetch(`${BASE_URL}/triage/patients`)
  if (!response.ok) throw new Error('Failed to load patients')
  return response.json()
}

/**
 * Discharge a patient from the queue
 * @param {string} patientId
 */
export async function dischargePatient(patientId) {
  const response = await fetch(`${BASE_URL}/triage/patients/${patientId}`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Failed to discharge patient')
  return response.json()
}

/**
 * Clear all patients from the queue
 */
export async function clearAllPatients() {
  const response = await fetch(`${BASE_URL}/triage/patients`, {
    method: 'DELETE',
  })
  if (!response.ok) throw new Error('Failed to clear patients')
  return response.json()
}
