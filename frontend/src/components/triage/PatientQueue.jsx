import { Siren, Users, AlertTriangle, X, RefreshCw, Trash2 } from 'lucide-react'
import TriageCard from './TriageCard'

const LEVEL_ORDER = { RED: 0, ORANGE: 1, YELLOW: 2, GREEN: 3 }

export default function PatientQueue({ patients, onDischarge, onClearAll, onRefresh, loading }) {
  const redCount = patients.filter(p => p.triage_level === 'RED').length
  const orangeCount = patients.filter(p => p.triage_level === 'ORANGE').length

  const sorted = [...patients].sort((a, b) => {
    const lo = LEVEL_ORDER[a.triage_level] ?? 4
    const hi = LEVEL_ORDER[b.triage_level] ?? 4
    if (lo !== hi) return lo - hi
    return b.risk_score - a.risk_score
  })

  return (
    <div className="triage-queue-panel">
      {/* Header */}
      <div className="triage-queue-header">
        <div className="triage-queue-title">
          <Siren size={16} style={{ color: 'var(--red)' }} />
          Live Patient Queue
          <span className="triage-queue-count">{patients.length}</span>
        </div>
        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
          <button
            className="triage-icon-btn"
            onClick={onRefresh}
            disabled={loading}
            title="Refresh queue"
            id="triage-refresh-btn"
          >
            <RefreshCw size={13} className={loading ? 'triage-spin' : ''} />
          </button>
          {patients.length > 0 && (
            <button
              className="triage-icon-btn triage-icon-btn-danger"
              onClick={onClearAll}
              title="Clear all patients"
              id="triage-clear-all-btn"
            >
              <Trash2 size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Critical Alert Banner */}
      {redCount > 0 && (
        <div className="triage-alert-banner" id="triage-critical-alert">
          <AlertTriangle size={14} className="triage-alert-icon" />
          <span>
            <strong>{redCount} CRITICAL</strong> patient{redCount > 1 ? 's' : ''} — Immediate attention required
          </span>
          {orangeCount > 0 && (
            <span className="triage-alert-orange">+{orangeCount} urgent</span>
          )}
        </div>
      )}

      {/* Level Summary Chips */}
      {patients.length > 0 && (
        <div className="triage-level-summary">
          {[
            { level: 'RED', color: '#ef4444', bg: 'rgba(239,68,68,0.1)', label: 'Critical' },
            { level: 'ORANGE', color: '#f97316', bg: 'rgba(249,115,22,0.1)', label: 'Urgent' },
            { level: 'YELLOW', color: '#f59e0b', bg: 'rgba(245,158,11,0.08)', label: 'Moderate' },
            { level: 'GREEN', color: '#22c55e', bg: 'rgba(34,197,94,0.08)', label: 'Low' },
          ].map(({ level, color, bg, label }) => {
            const count = patients.filter(p => p.triage_level === level).length
            if (count === 0) return null
            return (
              <div key={level} className="triage-summary-chip" style={{ background: bg, color, border: `1px solid ${color}30` }}>
                <span style={{ fontWeight: 800, fontSize: 16 }}>{count}</span>
                <span style={{ fontSize: 10, opacity: 0.85 }}>{label}</span>
              </div>
            )
          })}
        </div>
      )}

      {/* Patient List */}
      <div className="triage-queue-list">
        {sorted.length === 0 ? (
          <div className="triage-queue-empty">
            <Users size={32} style={{ color: 'var(--text-muted)', marginBottom: 12 }} />
            <div style={{ color: 'var(--text-muted)', fontSize: 14 }}>No patients in queue</div>
            <div style={{ color: 'var(--text-muted)', fontSize: 12, marginTop: 4 }}>
              Submit the form to assess a patient
            </div>
          </div>
        ) : (
          sorted.map(patient => (
            <TriageCard
              key={patient.patient_id}
              patient={patient}
              onDischarge={onDischarge}
              compact={true}
            />
          ))
        )}
      </div>
    </div>
  )
}
