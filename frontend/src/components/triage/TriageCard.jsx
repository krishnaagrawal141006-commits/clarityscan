import { useEffect, useState } from 'react'
import { Clock, X, AlertCircle, CheckCircle, Info, Stethoscope, Timer } from 'lucide-react'

const LEVEL_CONFIG = {
  RED: {
    label: 'HIGH RISK',
    emoji: '🔴',
    color: '#ef4444',
    glow: 'rgba(239,68,68,0.35)',
    bg: 'rgba(239,68,68,0.08)',
    border: 'rgba(239,68,68,0.4)',
    timeBg: 'rgba(239,68,68,0.15)',
    icon: AlertCircle,
    pulse: true,
    description: 'Immediate Emergency',
  },
  ORANGE: {
    label: 'URGENT',
    emoji: '🟠',
    color: '#f97316',
    glow: 'rgba(249,115,22,0.30)',
    bg: 'rgba(249,115,22,0.08)',
    border: 'rgba(249,115,22,0.4)',
    timeBg: 'rgba(249,115,22,0.15)',
    icon: AlertCircle,
    pulse: false,
    description: 'Urgent Care Required',
  },
  YELLOW: {
    label: 'MODERATE',
    emoji: '🟡',
    color: '#f59e0b',
    glow: 'rgba(245,158,11,0.25)',
    bg: 'rgba(245,158,11,0.06)',
    border: 'rgba(245,158,11,0.35)',
    timeBg: 'rgba(245,158,11,0.12)',
    icon: Info,
    pulse: false,
    description: 'Monitor Closely',
  },
  GREEN: {
    label: 'LOW PRIORITY',
    emoji: '🟢',
    color: '#22c55e',
    glow: 'rgba(34,197,94,0.20)',
    bg: 'rgba(34,197,94,0.06)',
    border: 'rgba(34,197,94,0.3)',
    timeBg: 'rgba(34,197,94,0.12)',
    icon: CheckCircle,
    pulse: false,
    description: 'Non-Urgent',
  },
}

function ElapsedTimer({ timestamp }) {
  const [elapsed, setElapsed] = useState('')

  useEffect(() => {
    const compute = () => {
      const diff = Math.floor((Date.now() - new Date(timestamp).getTime()) / 1000)
      if (diff < 60) return `${diff}s ago`
      if (diff < 3600) return `${Math.floor(diff / 60)}m ago`
      return `${Math.floor(diff / 3600)}h ago`
    }
    setElapsed(compute())
    const iv = setInterval(() => setElapsed(compute()), 10000)
    return () => clearInterval(iv)
  }, [timestamp])

  return <span>{elapsed}</span>
}

export default function TriageCard({ patient, onDischarge, compact = false }) {
  const cfg = LEVEL_CONFIG[patient.triage_level] || LEVEL_CONFIG.YELLOW
  const Icon = cfg.icon

  if (compact) {
    return (
      <div
        className={`triage-queue-item ${patient.triage_level === 'RED' ? 'triage-queue-item-red' : ''}`}
        style={{ borderLeftColor: cfg.color }}
        id={`triage-queue-${patient.patient_id}`}
      >
        <div className="triage-queue-level-dot" style={{
          background: cfg.color,
          boxShadow: cfg.pulse ? `0 0 8px ${cfg.color}` : 'none'
        }} />
        <div className="triage-queue-info">
          <div className="triage-queue-name">
            {patient.name}
            <span className="triage-queue-meta">{patient.age}y · {patient.gender}</span>
          </div>
          <div className="triage-queue-condition" style={{ color: cfg.color }}>
            {cfg.emoji} {patient.probable_condition}
          </div>
          {patient.symptoms?.length > 0 && (
            <div className="triage-queue-symptoms">
              {patient.symptoms.slice(0, 2).map(s => (
                <span key={s} className="triage-queue-tag">{s}</span>
              ))}
              {patient.symptoms.length > 2 && (
                <span className="triage-queue-tag">+{patient.symptoms.length - 2}</span>
              )}
            </div>
          )}
        </div>
        <div className="triage-queue-right">
          <div className="triage-level-pill" style={{ background: cfg.bg, color: cfg.color, border: `1px solid ${cfg.border}` }}>
            {patient.triage_level}
          </div>
          <div className="triage-queue-time" style={{ color: cfg.color }}>
            <Timer size={10} />
            {patient.time_to_doctor}
          </div>
          <div className="triage-queue-elapsed">
            <Clock size={10} />
            <ElapsedTimer timestamp={patient.timestamp} />
          </div>
          <button
            className="triage-discharge-btn"
            onClick={() => onDischarge(patient.patient_id)}
            id={`triage-discharge-${patient.patient_id}`}
            title="Discharge patient"
          >
            <X size={12} />
          </button>
        </div>
      </div>
    )
  }

  // Full card — shown after assessment
  return (
    <div
      className={`triage-result-card ${cfg.pulse ? 'triage-result-card-pulse' : ''}`}
      style={{
        background: cfg.bg,
        border: `1.5px solid ${cfg.border}`,
        boxShadow: `0 0 30px ${cfg.glow}, 0 4px 20px rgba(0,0,0,0.4)`,
      }}
      id={`triage-result-${patient.patient_id}`}
    >
      {/* Header */}
      <div className="triage-result-header">
        <div className="triage-result-level-section">
          <div
            className={`triage-result-level-badge ${cfg.pulse ? 'triage-badge-pulse' : ''}`}
            style={{ background: cfg.bg, color: cfg.color, border: `2px solid ${cfg.color}` }}
          >
            <span style={{ fontSize: 28 }}>{cfg.emoji}</span>
            <div>
              <div style={{ fontSize: 20, fontWeight: 800, letterSpacing: 1 }}>{cfg.label}</div>
              <div style={{ fontSize: 11, fontWeight: 500, opacity: 0.85 }}>{cfg.description}</div>
            </div>
          </div>
          <div className="triage-result-score-ring" style={{ '--score-color': cfg.color }}>
            <svg viewBox="0 0 64 64" style={{ width: 64, height: 64 }}>
              <circle cx="32" cy="32" r="28" fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
              <circle
                cx="32" cy="32" r="28"
                fill="none"
                stroke={cfg.color}
                strokeWidth="6"
                strokeDasharray={`${(patient.risk_score / 100) * 175.9} 175.9`}
                strokeLinecap="round"
                transform="rotate(-90 32 32)"
              />
            </svg>
            <div className="triage-result-score-text" style={{ color: cfg.color }}>
              <span style={{ fontSize: 18, fontWeight: 800 }}>{patient.risk_score}</span>
              <span style={{ fontSize: 9 }}>RISK</span>
            </div>
          </div>
        </div>

        <div className="triage-result-patient-info">
          <div className="triage-result-patient-name">{patient.name}</div>
          <div className="triage-result-patient-meta">
            {patient.age} years · {patient.gender} · ID: {patient.patient_id}
          </div>
        </div>

        {onDischarge && (
          <button
            className="triage-result-close"
            onClick={() => onDischarge(patient.patient_id)}
            id={`triage-close-${patient.patient_id}`}
            title="Discharge patient"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Condition & Time Row */}
      <div className="triage-result-condition-row">
        <div className="triage-result-condition">
          <Stethoscope size={14} style={{ color: cfg.color }} />
          <div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>Probable Condition</div>
            <div style={{ fontSize: 15, fontWeight: 700, color: cfg.color }}>{patient.probable_condition}</div>
          </div>
        </div>
        <div className="triage-result-time" style={{ background: cfg.timeBg, borderColor: cfg.border }}>
          <Clock size={15} style={{ color: cfg.color }} />
          <div>
            <div style={{ fontSize: 9, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8 }}>Doctor Needed In</div>
            <div style={{ fontSize: 20, fontWeight: 800, color: cfg.color, lineHeight: 1 }}>{patient.time_to_doctor}</div>
          </div>
        </div>
      </div>

      {/* Vitals Flags */}
      {patient.vitals_flags?.length > 0 && (
        <div className="triage-result-flags">
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
            ⚠️ Vital Flags
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {patient.vitals_flags.map((flag, i) => (
              <span key={i} className="triage-flag-chip" style={{ borderColor: cfg.border, color: cfg.color }}>
                {flag}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Symptoms */}
      {patient.symptoms?.length > 0 && (
        <div className="triage-result-section">
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 6 }}>
            Reported Symptoms
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {patient.symptoms.map((s, i) => (
              <span key={i} className="triage-symptom-result-chip">{s}</span>
            ))}
          </div>
        </div>
      )}

      {/* AI Reasoning */}
      {patient.reasoning && (
        <div className="triage-result-reasoning" style={{ borderColor: cfg.border }}>
          <div style={{ fontSize: 10, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: 0.8, marginBottom: 5 }}>
            🤖 AI Clinical Assessment
          </div>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
            {patient.reasoning}
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="triage-result-footer">
        <Clock size={11} style={{ color: 'var(--text-muted)' }} />
        <span style={{ fontSize: 11, color: 'var(--text-muted)' }}>
          Assessed at {new Date(patient.timestamp).toLocaleTimeString()}
        </span>
        {patient.model_used && patient.model_used !== 'rule-based' && (
          <span className="triage-model-badge">🧠 AI</span>
        )}
      </div>
    </div>
  )
}
