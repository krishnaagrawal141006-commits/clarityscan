import { useState, useEffect } from 'react'
import {
  Stethoscope, AlertTriangle, ArrowRight, ShieldAlert,
  Loader, RefreshCw, Download, Heart, AlertCircle,
  CheckCircle, X, BookOpen, Activity, ListChecks,
  ClipboardList, Info
} from 'lucide-react'
import { explainFindings, getCachedExplanation } from '../../services/api'

// ─── Severity config ──────────────────────────────────────
const SEVERITY_CONFIG = {
  'Low': {
    color: '#22c55e',
    bg: 'rgba(34,197,94,0.08)',
    border: 'rgba(34,197,94,0.25)',
    icon: '🟢',
    label: 'Low — Routine Follow-up',
  },
  'Medium': {
    color: '#f59e0b',
    bg: 'rgba(245,158,11,0.08)',
    border: 'rgba(245,158,11,0.25)',
    icon: '🟡',
    label: 'Medium — Worth Checking',
  },
  'Needs Attention': {
    color: '#f97316',
    bg: 'rgba(249,115,22,0.08)',
    border: 'rgba(249,115,22,0.25)',
    icon: '🟠',
    label: 'Needs Attention — See Doctor Soon',
  },
}

// ─── Model label helper ───────────────────────────────────
function getModelLabel(modelUsed) {
  if (!modelUsed || modelUsed === 'rule-based')
    return { label: 'Offline AI', color: 'var(--text-muted)', bg: 'var(--bg-surface)' }
  if (modelUsed.includes('nemotron-ultra'))
    return { label: '⚡ NVIDIA Nemotron Ultra 253B', color: '#76b900', bg: 'rgba(118,185,0,0.08)' }
  if (modelUsed.includes('llama'))
    return { label: '⚡ NVIDIA NIM · Llama', color: '#76b900', bg: 'rgba(118,185,0,0.08)' }
  if (modelUsed.includes('gemini'))
    return { label: '🔷 Gemini 1.5 Flash', color: '#4285f4', bg: 'rgba(66,133,244,0.08)' }
  return { label: modelUsed, color: 'var(--blue)', bg: 'rgba(59,130,246,0.08)' }
}

// ─── Parse report — try JSON, otherwise keep raw string ──
function parseReport(explanation) {
  if (!explanation) return null
  if (typeof explanation === 'object') return explanation
  try {
    let s = explanation.trim()
    if (s.startsWith('```')) {
      s = s.split('\n').slice(1).join('\n').rsplit?.('```', 1)?.[0] ?? s
    }
    return JSON.parse(s)
  } catch {
    return { _raw: explanation }
  }
}

// ─── JSON Report Card Renderer ────────────────────────────
function JSONReportView({ report }) {
  const sev = SEVERITY_CONFIG[report.severity] || SEVERITY_CONFIG['Low']

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>

      {/* Severity badge */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        padding: '10px 14px',
        background: sev.bg, border: `1px solid ${sev.border}`,
        borderRadius: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ fontSize: 18 }}>{sev.icon}</span>
          <div>
            <div style={{ fontSize: 11, fontWeight: 700, color: sev.color, letterSpacing: '0.3px' }}>
              SEVERITY
            </div>
            <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--text-primary)' }}>
              {sev.label}
            </div>
          </div>
        </div>
        <Activity size={18} color={sev.color} />
      </div>

      {/* Summary */}
      <div style={{
        padding: '12px 14px',
        background: 'rgba(59,130,246,0.05)',
        border: '1px solid rgba(59,130,246,0.15)',
        borderRadius: 10,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
          <Info size={13} color='var(--blue)' />
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--blue)', letterSpacing: '0.3px' }}>
            WHAT WAS FOUND
          </span>
        </div>
        <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, margin: 0 }}>
          {report.summary}
        </p>
      </div>

      {/* Conditions */}
      {report.conditions?.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <BookOpen size={13} color='#a855f7' />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#a855f7', letterSpacing: '0.3px' }}>
              YOUR CONDITIONS EXPLAINED
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {report.conditions.map((c, i) => (
              <div key={i} style={{
                padding: '10px 12px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 8,
                borderLeft: '3px solid #a855f7',
              }}>
                <div style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)', marginBottom: 4 }}>
                  {c.name}
                </div>
                <div style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {c.explanation}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* What it means */}
      {report.what_it_means && (
        <div style={{
          padding: '10px 12px',
          background: 'rgba(34,197,94,0.05)',
          border: '1px solid rgba(34,197,94,0.15)',
          borderRadius: 8,
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 6 }}>
            <Heart size={12} color='#22c55e' />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#22c55e', letterSpacing: '0.3px' }}>
              WHAT THIS MEANS FOR YOUR DAILY LIFE
            </span>
          </div>
          <p style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
            {report.what_it_means}
          </p>
        </div>
      )}

      {/* Next Steps */}
      {report.next_steps?.length > 0 && (
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <ListChecks size={13} color='#f59e0b' />
            <span style={{ fontSize: 11, fontWeight: 700, color: '#f59e0b', letterSpacing: '0.3px' }}>
              YOUR NEXT STEPS
            </span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            {report.next_steps.map((step, i) => (
              <div key={i} style={{
                display: 'flex', alignItems: 'flex-start', gap: 10,
                padding: '8px 12px',
                background: 'var(--bg-surface)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 7,
              }}>
                <span style={{
                  minWidth: 20, height: 20, borderRadius: '50%',
                  background: 'rgba(245,158,11,0.12)',
                  color: '#f59e0b', fontSize: 10, fontWeight: 800,
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  flexShrink: 0, marginTop: 1,
                }}>
                  {i + 1}
                </span>
                <span style={{ fontSize: 12, color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                  {step}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

// ─── Main Component ────────────────────────────────────────
export default function PatientReport({ fileId, scanType, findings, onClose }) {
  const [report, setReport]       = useState(null)   // parsed object or {_raw}
  const [loading, setLoading]     = useState(false)
  const [error, setError]         = useState(null)
  const [generated, setGenerated] = useState(null)
  const [modelUsed, setModelUsed] = useState(null)

  // Try to load cached explanation on mount
  useEffect(() => {
    if (!fileId) return
    getCachedExplanation(fileId)
      .then((cached) => {
        if (cached?.parsed_report) {
          setReport(cached.parsed_report)
          setGenerated(cached.generated_at)
          setModelUsed(cached.model_used || null)
        } else if (cached?.explanation) {
          setReport(parseReport(cached.explanation))
          setGenerated(cached.generated_at)
          setModelUsed(cached.model_used || null)
        }
      })
      .catch(() => {})
  }, [fileId])

  const generate = async () => {
    if (!findings?.length) return
    setLoading(true)
    setError(null)
    try {
      const result = await explainFindings(fileId, scanType, findings)
      setReport(result.parsed_report || parseReport(result.explanation))
      setGenerated(result.generated_at)
      setModelUsed(result.model_used || null)
    } catch (err) {
      setError(err.message || 'Failed to generate explanation')
    } finally {
      setLoading(false)
    }
  }

  const handleDownload = () => {
    if (!report) return
    let text = ''
    if (report._raw) {
      text = report._raw
    } else {
      text = `ClarityScan Patient Report\n${'='.repeat(40)}\n\n`
      text += `Summary:\n${report.summary}\n\n`
      text += `Severity: ${report.severity}\n\n`
      text += `Conditions:\n${report.conditions?.map(c => `• ${c.name}: ${c.explanation}`).join('\n') || ''}\n\n`
      text += `What It Means:\n${report.what_it_means}\n\n`
      text += `Next Steps:\n${report.next_steps?.map((s, i) => `${i + 1}. ${s}`).join('\n') || ''}\n\n`
      text += 'AI-assisted report. Not a medical diagnosis. Always consult a qualified clinician.'
    }
    const blob = new Blob([text], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `ClarityScan_PatientReport_${fileId}.txt`
    a.click()
    URL.revokeObjectURL(url)
  }

  const m = getModelLabel(modelUsed)
  const isJson = report && !report._raw

  return (
    <div style={{
      display: 'flex', flexDirection: 'column', height: '100%',
      background: 'var(--bg-panel)',
      borderLeft: '1px solid var(--border-subtle)',
    }}>
      {/* Header */}
      <div style={{
        padding: '14px 16px',
        borderBottom: '1px solid var(--border-subtle)',
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        flexShrink: 0,
        background: 'linear-gradient(135deg, rgba(59,130,246,0.06) 0%, rgba(168,85,247,0.04) 100%)',
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 9 }}>
          <div style={{
            width: 28, height: 28, borderRadius: 7,
            background: 'linear-gradient(135deg, var(--blue), #a855f7)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 0 12px rgba(59,130,246,0.3)',
          }}>
            <Stethoscope size={14} color="white" />
          </div>
          <div>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--text-primary)' }}>
              Patient Report
            </div>
            <div style={{ fontSize: 10, color: 'var(--text-muted)', marginTop: 1 }}>
              AI Clinical Explainer — {scanType?.toUpperCase()} MRI
            </div>
          </div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          {report && (
            <button className="btn btn-ghost btn-sm" onClick={handleDownload} title="Download report">
              <Download size={13} />
            </button>
          )}
          {report && (
            <button className="btn btn-ghost btn-sm" onClick={generate} title="Regenerate" style={{ gap: 4 }}>
              <RefreshCw size={12} />
            </button>
          )}
          {onClose && (
            <button className="btn btn-ghost btn-sm" onClick={onClose}>
              <X size={13} />
            </button>
          )}
        </div>
      </div>

      {/* Body */}
      <div style={{ flex: 1, overflowY: 'auto', padding: 16 }}>

        {/* Empty state */}
        {!findings?.length && !report && (
          <div style={{
            textAlign: 'center', padding: '40px 20px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 12,
          }}>
            <div style={{
              width: 48, height: 48, borderRadius: 12,
              background: 'var(--blue-glow)', border: '1px solid rgba(59,130,246,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <BookOpen size={22} color="var(--blue)" />
            </div>
            <h3 style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 600 }}>
              No Findings to Explain
            </h3>
            <p style={{ fontSize: 12, color: 'var(--text-muted)', maxWidth: 220, lineHeight: 1.6 }}>
              Run the AI analysis first to generate findings, then come back here for a patient-friendly explanation.
            </p>
          </div>
        )}

        {/* Generate prompt */}
        {findings?.length > 0 && !report && !loading && (
          <div style={{
            textAlign: 'center', padding: '28px 16px',
            display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14,
          }}>
            <div style={{
              width: 52, height: 52, borderRadius: 14,
              background: 'linear-gradient(135deg, rgba(59,130,246,0.15), rgba(168,85,247,0.15))',
              border: '1px solid rgba(59,130,246,0.2)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
            }}>
              <Stethoscope size={24} color="var(--blue)" />
            </div>
            <div>
              <h3 style={{ fontSize: 14, color: 'var(--text-primary)', fontWeight: 700, marginBottom: 6 }}>
                Explain Findings to Patient
              </h3>
              <p style={{ fontSize: 12, color: 'var(--text-muted)', lineHeight: 1.6, maxWidth: 240 }}>
                Generate a plain-language clinical summary for the <strong>{findings.length} finding(s)</strong> detected.
                Uses RAG medical knowledge + clinical AI prompt.
              </p>
            </div>

            {/* Finding preview chips */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, justifyContent: 'center', maxWidth: 280 }}>
              {findings.map((f, i) => (
                <span key={i} style={{
                  fontSize: 10, padding: '3px 8px',
                  background: 'var(--bg-surface)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 4, color: 'var(--text-secondary)',
                }}>
                  {f.label?.split(' ').slice(0, 3).join(' ')}
                </span>
              ))}
            </div>

            {error && (
              <div style={{
                background: 'rgba(239,68,68,0.08)', border: '1px solid rgba(239,68,68,0.2)',
                borderRadius: 8, padding: '10px 14px', fontSize: 12, color: 'var(--red-light)',
                display: 'flex', alignItems: 'center', gap: 6,
              }}>
                <AlertCircle size={13} /> {error}
              </div>
            )}

            <button
              className="btn btn-primary"
              onClick={generate}
              style={{ gap: 7, paddingLeft: 18, paddingRight: 18 }}
            >
              <Stethoscope size={14} />
              Generate Patient Report
              <ArrowRight size={13} />
            </button>

            <div style={{ fontSize: 10, color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 4, flexWrap: 'wrap', justifyContent: 'center' }}>
              <ShieldAlert size={10} />
              RAG-enhanced · Clinical system prompt
              <span style={{
                background: 'rgba(118,185,0,0.1)', color: '#76b900',
                border: '1px solid rgba(118,185,0,0.25)',
                borderRadius: 4, padding: '1px 6px', fontSize: 9, fontWeight: 700,
              }}>NVIDIA NIM</span>
              <span style={{ color: 'var(--text-muted)' }}>· AI-assisted only</span>
            </div>
          </div>
        )}

        {/* Loading */}
        {loading && (
          <div style={{
            display: 'flex', flexDirection: 'column', alignItems: 'center',
            padding: '48px 16px', gap: 16,
          }}>
            <div style={{ position: 'relative' }}>
              <div style={{
                width: 48, height: 48, borderRadius: '50%',
                border: '3px solid var(--border-subtle)',
                borderTopColor: 'var(--blue)',
                animation: 'spin 0.8s linear infinite',
              }} />
              <div style={{
                position: 'absolute', inset: 0, display: 'flex',
                alignItems: 'center', justifyContent: 'center',
              }}>
                <Stethoscope size={16} color="var(--blue)" />
              </div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <p style={{ fontSize: 13, color: 'var(--text-primary)', fontWeight: 600, marginBottom: 4 }}>
                Generating Patient Report…
              </p>
              <p style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Using simple, safe language · No jargon
              </p>
            </div>
          </div>
        )}

        {/* Report content */}
        {report && !loading && (
          <div>
            {/* AI generated badge */}
            <div style={{
              marginBottom: 14, padding: '8px 12px',
              background: 'rgba(118,185,0,0.05)',
              border: '1px solid rgba(118,185,0,0.2)',
              borderRadius: 8,
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <CheckCircle size={12} color="#76b900" />
                <span style={{ fontSize: 11, color: '#76b900', fontWeight: 700 }}>
                  Report Ready
                </span>
                {generated && (
                  <span style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                    · {new Date(generated * 1000).toLocaleTimeString()}
                  </span>
                )}
              </div>
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                background: m.bg, color: m.color,
                border: `1px solid ${m.color}30`,
                borderRadius: 4, padding: '2px 8px',
                fontSize: 10, fontWeight: 600,
              }}>
                {m.label}
              </span>
            </div>

            {/* Render JSON card or raw text */}
            {isJson
              ? <JSONReportView report={report} />
              : (
                <div style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.7, whiteSpace: 'pre-wrap' }}>
                  {report._raw}
                </div>
              )
            }
          </div>
        )}
      </div>

      {/* Footer */}
      <div style={{
        padding: '8px 16px',
        borderTop: '1px solid var(--border-subtle)',
        background: 'var(--bg-surface)',
        flexShrink: 0,
        display: 'flex', flexDirection: 'column', gap: 5,
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{
            fontSize: 9, fontWeight: 800, letterSpacing: '0.5px',
            color: '#76b900', background: 'rgba(118,185,0,0.08)',
            border: '1px solid rgba(118,185,0,0.2)',
            borderRadius: 3, padding: '1px 5px',
          }}>
            ⚡ NVIDIA NIM
          </span>
          <span style={{ fontSize: 9, color: 'var(--text-muted)' }}>
            Nemotron Ultra 253B · Clinical AI · RAG-enhanced
          </span>
        </div>
        <div style={{
          fontSize: 10, color: 'var(--text-muted)',
          display: 'flex', alignItems: 'flex-start', gap: 5, lineHeight: 1.5,
        }}>
          <AlertTriangle size={10} style={{ marginTop: 2, flexShrink: 0, color: 'var(--yellow)' }} />
          AI-assisted report. Not a medical diagnosis. Always consult a qualified clinician.
        </div>
      </div>
    </div>
  )
}
