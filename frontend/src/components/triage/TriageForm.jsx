import { useState, useCallback } from 'react'
import {
  Activity, User, Calendar, Stethoscope, Heart, Thermometer,
  Wind, Droplets, AlertTriangle, ChevronDown, ChevronUp, Loader2
} from 'lucide-react'

// ── Symptom presets ─────────────────────────────────────────────
const SYMPTOM_OPTIONS = [
  { id: 'chest_pain', label: 'Chest Pain', icon: '💔', critical: true },
  { id: 'breathing_difficulty', label: 'Breathing Difficulty', icon: '🫁', critical: true },
  { id: 'unconscious', label: 'Unconscious / Unresponsive', icon: '😵', critical: true },
  { id: 'severe_bleeding', label: 'Severe Bleeding', icon: '🩸', critical: true },
  { id: 'stroke_symptoms', label: 'Stroke Symptoms', icon: '🧠', critical: true },
  { id: 'seizure', label: 'Seizure', icon: '⚡', critical: true },
  { id: 'high_fever', label: 'High Fever', icon: '🌡️', critical: false },
  { id: 'severe_headache', label: 'Severe Headache', icon: '🤕', critical: false },
  { id: 'vomiting', label: 'Vomiting / Nausea', icon: '🤢', critical: false },
  { id: 'abdominal_pain', label: 'Abdominal Pain', icon: '🫄', critical: false },
  { id: 'dizziness', label: 'Dizziness / Fainting', icon: '💫', critical: false },
  { id: 'allergic_reaction', label: 'Allergic Reaction', icon: '🌿', critical: false },
  { id: 'back_pain', label: 'Back / Neck Pain', icon: '🦴', critical: false },
  { id: 'minor_injury', label: 'Minor Injury / Cut', icon: '🩹', critical: false },
  { id: 'cough', label: 'Persistent Cough', icon: '😮‍💨', critical: false },
  { id: 'palpitations', label: 'Heart Palpitations', icon: '💓', critical: false },
]

const HISTORY_OPTIONS = [
  'Diabetes', 'Hypertension', 'Heart Disease', 'Asthma / COPD',
  'Kidney Disease', 'Stroke History', 'Cancer', 'Blood Disorders',
  'Liver Disease', 'Immunocompromised', 'Pregnancy', 'Allergies',
]

const GENDER_OPTIONS = ['Male', 'Female', 'Other']

export default function TriageForm({ onSubmit, loading }) {
  const [name, setName] = useState('')
  const [age, setAge] = useState('')
  const [gender, setGender] = useState('Male')
  const [selectedSymptoms, setSelectedSymptoms] = useState(new Set())
  const [selectedHistory, setSelectedHistory] = useState(new Set())
  const [vitals, setVitals] = useState({
    bp_systolic: '',
    bp_diastolic: '',
    pulse: '',
    oxygen: '',
    temperature: '',
    respiratory_rate: '',
  })
  const [showAllSymptoms, setShowAllSymptoms] = useState(false)
  const [errors, setErrors] = useState({})

  const toggleSymptom = useCallback((id) => {
    setSelectedSymptoms(prev => {
      const next = new Set(prev)
      next.has(id) ? next.delete(id) : next.add(id)
      return next
    })
  }, [])

  const toggleHistory = useCallback((item) => {
    setSelectedHistory(prev => {
      const next = new Set(prev)
      next.has(item) ? next.delete(item) : next.add(item)
      return next
    })
  }, [])

  const updateVital = (key, value) => {
    setVitals(prev => ({ ...prev, [key]: value }))
  }

  const validate = () => {
    const errs = {}
    if (!name.trim()) errs.name = 'Patient name required'
    if (!age || isNaN(age) || age < 0 || age > 120) errs.age = 'Valid age required (0–120)'
    return errs
  }

  const handleSubmit = (e) => {
    e.preventDefault()
    const errs = validate()
    if (Object.keys(errs).length > 0) {
      setErrors(errs)
      return
    }
    setErrors({})

    const payload = {
      name: name.trim(),
      age: parseInt(age),
      gender,
      symptoms: Array.from(selectedSymptoms).map(id =>
        SYMPTOM_OPTIONS.find(s => s.id === id)?.label || id
      ),
      medical_history: Array.from(selectedHistory),
      vitals: {
        ...(vitals.bp_systolic ? { bp_systolic: parseInt(vitals.bp_systolic) } : {}),
        ...(vitals.bp_diastolic ? { bp_diastolic: parseInt(vitals.bp_diastolic) } : {}),
        ...(vitals.pulse ? { pulse: parseInt(vitals.pulse) } : {}),
        ...(vitals.oxygen ? { oxygen: parseInt(vitals.oxygen) } : {}),
        ...(vitals.temperature ? { temperature: parseFloat(vitals.temperature) } : {}),
        ...(vitals.respiratory_rate ? { respiratory_rate: parseInt(vitals.respiratory_rate) } : {}),
      },
    }
    onSubmit(payload)
  }

  const displaySymptoms = showAllSymptoms ? SYMPTOM_OPTIONS : SYMPTOM_OPTIONS.slice(0, 8)
  const criticalSelected = Array.from(selectedSymptoms).some(
    id => SYMPTOM_OPTIONS.find(s => s.id === id)?.critical
  )

  return (
    <form className="triage-form" onSubmit={handleSubmit} id="triage-patient-form">
      {/* ── Patient Info ─────────────────────────────── */}
      <div className="triage-form-section">
        <div className="triage-form-section-title">
          <User size={14} />
          Patient Information
        </div>
        <div className="triage-input-row">
          <div className="triage-input-group" style={{ flex: 2 }}>
            <label className="triage-label">Full Name *</label>
            <input
              id="triage-patient-name"
              type="text"
              className={`triage-input ${errors.name ? 'error' : ''}`}
              value={name}
              onChange={e => setName(e.target.value)}
              placeholder="Patient full name"
              autoComplete="off"
            />
            {errors.name && <span className="triage-error">{errors.name}</span>}
          </div>
          <div className="triage-input-group" style={{ flex: 1 }}>
            <label className="triage-label">Age *</label>
            <input
              id="triage-patient-age"
              type="number"
              className={`triage-input ${errors.age ? 'error' : ''}`}
              value={age}
              onChange={e => setAge(e.target.value)}
              placeholder="Years"
              min={0} max={120}
            />
            {errors.age && <span className="triage-error">{errors.age}</span>}
          </div>
          <div className="triage-input-group" style={{ flex: 1 }}>
            <label className="triage-label">Gender</label>
            <div className="triage-gender-select">
              {GENDER_OPTIONS.map(g => (
                <button
                  key={g}
                  type="button"
                  id={`triage-gender-${g.toLowerCase()}`}
                  className={`triage-gender-btn ${gender === g ? 'active' : ''}`}
                  onClick={() => setGender(g)}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* ── Symptoms ─────────────────────────────────── */}
      <div className="triage-form-section">
        <div className="triage-form-section-title">
          <Stethoscope size={14} />
          Symptoms
          {criticalSelected && (
            <span className="triage-critical-badge">
              <AlertTriangle size={10} /> Critical
            </span>
          )}
        </div>
        <div className="triage-symptoms-grid">
          {displaySymptoms.map(sym => (
            <button
              key={sym.id}
              type="button"
              id={`triage-symptom-${sym.id}`}
              className={`triage-symptom-chip ${selectedSymptoms.has(sym.id) ? 'selected' : ''} ${sym.critical ? 'critical' : ''}`}
              onClick={() => toggleSymptom(sym.id)}
            >
              <span>{sym.icon}</span>
              <span>{sym.label}</span>
            </button>
          ))}
        </div>
        <button
          type="button"
          className="triage-show-more"
          onClick={() => setShowAllSymptoms(p => !p)}
          id="triage-show-more-symptoms"
        >
          {showAllSymptoms
            ? <><ChevronUp size={12} /> Show fewer</>
            : <><ChevronDown size={12} /> Show all {SYMPTOM_OPTIONS.length} symptoms</>
          }
        </button>
      </div>

      {/* ── Vitals ───────────────────────────────────── */}
      <div className="triage-form-section">
        <div className="triage-form-section-title">
          <Activity size={14} />
          Vital Signs
          <span className="triage-label-hint">Leave blank if not measured</span>
        </div>
        <div className="triage-vitals-grid">
          <div className="triage-vital-input">
            <div className="triage-vital-icon" style={{ color: 'var(--red)' }}>
              <Heart size={14} />
            </div>
            <div className="triage-vital-fields">
              <label className="triage-label">Blood Pressure (mmHg)</label>
              <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                <input
                  id="triage-vital-bp-sys"
                  type="number"
                  className="triage-input triage-vital-num"
                  value={vitals.bp_systolic}
                  onChange={e => updateVital('bp_systolic', e.target.value)}
                  placeholder="Sys"
                  min={0} max={300}
                />
                <span style={{ color: 'var(--text-muted)', fontSize: 16 }}>/</span>
                <input
                  id="triage-vital-bp-dia"
                  type="number"
                  className="triage-input triage-vital-num"
                  value={vitals.bp_diastolic}
                  onChange={e => updateVital('bp_diastolic', e.target.value)}
                  placeholder="Dia"
                  min={0} max={200}
                />
              </div>
            </div>
          </div>

          <div className="triage-vital-input">
            <div className="triage-vital-icon" style={{ color: 'var(--teal)' }}>
              <Activity size={14} />
            </div>
            <div className="triage-vital-fields">
              <label className="triage-label">Pulse (bpm)</label>
              <input
                id="triage-vital-pulse"
                type="number"
                className="triage-input"
                value={vitals.pulse}
                onChange={e => updateVital('pulse', e.target.value)}
                placeholder="e.g. 72"
                min={0} max={300}
              />
            </div>
          </div>

          <div className="triage-vital-input">
            <div className="triage-vital-icon" style={{ color: 'var(--blue)' }}>
              <Droplets size={14} />
            </div>
            <div className="triage-vital-fields">
              <label className="triage-label">SpO2 (%)</label>
              <input
                id="triage-vital-oxygen"
                type="number"
                className="triage-input"
                value={vitals.oxygen}
                onChange={e => updateVital('oxygen', e.target.value)}
                placeholder="e.g. 98"
                min={0} max={100}
              />
            </div>
          </div>

          <div className="triage-vital-input">
            <div className="triage-vital-icon" style={{ color: 'var(--yellow)' }}>
              <Thermometer size={14} />
            </div>
            <div className="triage-vital-fields">
              <label className="triage-label">Temperature (°F)</label>
              <input
                id="triage-vital-temp"
                type="number"
                className="triage-input"
                value={vitals.temperature}
                onChange={e => updateVital('temperature', e.target.value)}
                placeholder="e.g. 98.6"
                step="0.1" min={90} max={115}
              />
            </div>
          </div>

          <div className="triage-vital-input">
            <div className="triage-vital-icon" style={{ color: 'var(--purple)' }}>
              <Wind size={14} />
            </div>
            <div className="triage-vital-fields">
              <label className="triage-label">Respiratory Rate (/min)</label>
              <input
                id="triage-vital-rr"
                type="number"
                className="triage-input"
                value={vitals.respiratory_rate}
                onChange={e => updateVital('respiratory_rate', e.target.value)}
                placeholder="e.g. 16"
                min={0} max={60}
              />
            </div>
          </div>
        </div>
      </div>

      {/* ── Medical History ───────────────────────────── */}
      <div className="triage-form-section">
        <div className="triage-form-section-title">
          <Calendar size={14} />
          Medical History
          <span className="triage-label-hint">Select all that apply</span>
        </div>
        <div className="triage-history-grid">
          {HISTORY_OPTIONS.map(item => (
            <label key={item} className={`triage-history-chip ${selectedHistory.has(item) ? 'selected' : ''}`}>
              <input
                type="checkbox"
                checked={selectedHistory.has(item)}
                onChange={() => toggleHistory(item)}
                id={`triage-history-${item.replace(/\s+/g, '-').toLowerCase()}`}
                style={{ display: 'none' }}
              />
              {item}
            </label>
          ))}
        </div>
      </div>

      {/* ── Submit ────────────────────────────────────── */}
      <button
        type="submit"
        className="triage-submit-btn"
        disabled={loading}
        id="triage-assess-btn"
      >
        {loading ? (
          <>
            <Loader2 size={16} className="triage-spin" />
            AI Assessing Patient...
          </>
        ) : (
          <>
            <Activity size={16} />
            Assess Patient Now
          </>
        )}
      </button>
    </form>
  )
}
