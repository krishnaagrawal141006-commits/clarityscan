import { useState, useRef, useEffect, useCallback } from 'react'
import { X, Send, Bot, User, AlertTriangle, MessageSquare, Sparkles, RefreshCw } from 'lucide-react'
import { chatWithPatient, getCachedExplanation } from '../../services/api'

const DISCLAIMER = '⚕️ This is an AI assistant. Please consult a doctor for medical advice.'

const QUICK_PROMPTS = [
  'What should I do next?',
  'Is this serious?',
  'Will I feel pain?',
  'How long will recovery take?',
]

// ─── Build a readable text summary from the cached parsed_report ─────────────
function buildContextFromReport(report) {
  if (!report) return ''
  const lines = []
  if (report.summary)      lines.push(`Summary: ${report.summary}`)
  if (report.severity)     lines.push(`Severity: ${report.severity}`)
  if (report.conditions?.length) {
    report.conditions.forEach((c) =>
      lines.push(`- ${c.name}: ${c.explanation}`)
    )
  }
  if (report.what_it_means) lines.push(`Daily life: ${report.what_it_means}`)
  if (report.next_steps?.length)
    lines.push(`Next steps: ${report.next_steps.slice(0, 3).join('; ')}`)
  return lines.join('\n')
}

// ─── Build a readable text summary from raw analysis findings ────────────────
function buildContextFromFindings(findings = []) {
  if (!findings.length) return ''
  return findings
    .slice(0, 6)
    .map((f) => `- ${f.label || f} (${f.severity || 'unknown severity'})`)
    .join('\n')
}

// ─── The auto-opening question sent on behalf of the patient ─────────────────
const AUTO_QUESTION =
  'Please explain my scan results in very simple language. What did the scan find, what does it mean for me, and what should I do next?'

export default function PatientChatModal({ patient, onClose }) {
  const [messages, setMessages]   = useState([])
  const [input, setInput]         = useState('')
  const [loading, setLoading]     = useState(false)
  const [initDone, setInitDone]   = useState(false)
  const bottomRef  = useRef(null)
  const inputRef   = useRef(null)

  // ── Scroll to bottom whenever messages change ──────────────────────────────
  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages, loading])

  // ── Focus input after init ─────────────────────────────────────────────────
  useEffect(() => {
    if (initDone) inputRef.current?.focus()
  }, [initDone])

  // ── Close on Escape ────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose])

  // ── Auto-explain on mount: fetch cached report + call AI ──────────────────
  const autoExplain = useCallback(async () => {
    setLoading(true)

    // 1. Try to get cached explain JSON for richer context
    let reportContext = ''
    try {
      const cached = await getCachedExplanation(patient.file_id)
      if (cached?.parsed_report) {
        reportContext = buildContextFromReport(cached.parsed_report)
      }
    } catch (_) {}

    // 2. Fall back to inline findings from the patient object
    if (!reportContext && patient.findings?.length) {
      reportContext = buildContextFromFindings(patient.findings)
    }

    // 3. Build the extra context sent to backend
    const context = {
      risk_level:      patient.risk_level || '',
      symptoms:        patient.symptoms   || '',
      findings:        patient.findings   || [],
      recommendations: patient.recommendations || [],
      _report_context: reportContext,          // passed as part of question
    }

    // 4. The question includes the pre-fetched context so the AI has full info
    const richQuestion = reportContext
      ? `${AUTO_QUESTION}\n\nHere is the technical scan report data:\n${reportContext}`
      : AUTO_QUESTION

    try {
      const { reply } = await chatWithPatient(
        patient.patient_id || patient.file_id || 'unknown',
        richQuestion,
        context
      )
      setMessages([
        {
          id:   'auto-1',
          role: 'assistant',
          text: reply,
          ts:   Date.now(),
          isAuto: true,
        },
      ])
    } catch (_) {
      // Soft failure — show a friendly fallback instead of an error
      setMessages([
        {
          id:   'auto-fallback',
          role: 'assistant',
          text:
            "Hello! I'm your Patient Assistant. I wasn't able to load your report right now, " +
            'but feel free to ask me anything about your scan and I will do my best to help you. 😊',
          ts: Date.now(),
        },
      ])
    } finally {
      setLoading(false)
      setInitDone(true)
    }
  }, [patient])  // eslint-disable-line

  useEffect(() => { autoExplain() }, [autoExplain])

  // ── Send a user message ────────────────────────────────────────────────────
  const sendMessage = async (text = input.trim()) => {
    if (!text || loading) return

    const userMsg = { id: Date.now(), role: 'user', text, ts: Date.now() }
    setMessages((prev) => [...prev, userMsg])
    setInput('')
    setLoading(true)

    try {
      const { reply } = await chatWithPatient(
        patient.patient_id || patient.file_id || 'unknown',
        text,
        {
          risk_level:      patient.risk_level      || '',
          symptoms:        patient.symptoms         || '',
          findings:        patient.findings         || [],
          recommendations: patient.recommendations  || [],
        }
      )
      setMessages((prev) => [
        ...prev,
        { id: Date.now() + 1, role: 'assistant', text: reply, ts: Date.now() },
      ])
    } catch (_) {
      setMessages((prev) => [
        ...prev,
        {
          id:      Date.now() + 1,
          role:    'assistant',
          text:    "I'm sorry, I had trouble connecting. Please try again in a moment. ⚕️ Please consult your doctor for personalised advice.",
          ts:      Date.now(),
          isError: true,
        },
      ])
    } finally {
      setLoading(false)
    }
  }

  const handleKey = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage() }
  }

  const getRiskColor = (risk = '') => {
    const r = risk.toLowerCase()
    if (r.includes('high') || r.includes('critical')) return 'var(--red)'
    if (r.includes('medium') || r.includes('moderate')) return 'var(--yellow)'
    if (r.includes('low')) return 'var(--green)'
    return 'var(--text-muted)'
  }

  // ── Render ─────────────────────────────────────────────────────────────────
  return (
    <>
      {/* Backdrop */}
      <div className="chat-modal-backdrop" onClick={onClose} />

      {/* Modal */}
      <div className="chat-modal" role="dialog" aria-modal="true" aria-label="Patient Assistant">

        {/* Header */}
        <div className="chat-modal-header">
          <div className="chat-modal-header-left">
            <div className="chat-modal-avatar">
              <Bot size={18} />
            </div>
            <div>
              <div className="chat-modal-title">Patient Assistant</div>
              <div className="chat-modal-subtitle">
                <span className="chat-online-dot" />
                AI-powered · Explains in simple language
              </div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
            {/* Re-explain button */}
            <button
              className="btn btn-ghost btn-icon"
              onClick={() => { setMessages([]); setInitDone(false); autoExplain() }}
              title="Re-explain report"
              disabled={loading}
            >
              <RefreshCw size={14} style={ loading ? { animation: 'spin 1s linear infinite' } : {} } />
            </button>
            <button className="btn btn-ghost btn-icon" onClick={onClose} aria-label="Close chat">
              <X size={16} />
            </button>
          </div>
        </div>

        {/* Patient info bar */}
        <div className="chat-patient-bar">
          <div className="chat-patient-info">
            <span className="chat-patient-label">Patient</span>
            <span className="chat-patient-value">{patient.patient_id || '—'}</span>
          </div>
          {patient.status && (
            <div className="chat-patient-info">
              <span className="chat-patient-label">Status</span>
              <span className="chat-patient-value">{patient.status}</span>
            </div>
          )}
          {patient.risk_level && (
            <div className="chat-patient-info">
              <span className="chat-patient-label">Risk</span>
              <span className="chat-patient-value" style={{ color: getRiskColor(patient.risk_level), fontWeight: 700 }}>
                {patient.risk_level}
              </span>
            </div>
          )}
          <div className="chat-ai-badge">
            <Sparkles size={11} />
            NVIDIA NIM
          </div>
        </div>

        {/* ── Messages ── */}
        <div className="chat-messages" id="chat-messages-list">

          {/* Initial loading skeleton — while auto-explaining */}
          {messages.length === 0 && loading && (
            <div className="chat-auto-loading">
              <div className="chat-auto-loading-icon">
                <Bot size={20} />
              </div>
              <div className="chat-auto-loading-text">
                <div className="chat-auto-loading-title">Analysing your scan report…</div>
                <div className="chat-auto-loading-sub">
                  Reading technical findings and preparing a simple explanation for you
                </div>
                <div className="chat-auto-loading-dots">
                  <span /><span /><span />
                </div>
              </div>
            </div>
          )}

          {/* Auto-summary label */}
          {messages.length > 0 && messages[0].isAuto && (
            <div className="chat-section-label">
              <Sparkles size={10} />
              Your scan explained in simple language
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`chat-message chat-message--${msg.role}${msg.isError ? ' chat-message--error' : ''}`}
            >
              {msg.role === 'assistant' && (
                <div className="chat-bubble-avatar">
                  <Bot size={13} />
                </div>
              )}
              <div className="chat-bubble">
                <p>{msg.text}</p>
              </div>
              {msg.role === 'user' && (
                <div className="chat-bubble-avatar chat-bubble-avatar--user">
                  <User size={13} />
                </div>
              )}
            </div>
          ))}

          {/* Typing indicator — follow-up messages */}
          {loading && messages.length > 0 && (
            <div className="chat-message chat-message--assistant">
              <div className="chat-bubble-avatar"><Bot size={13} /></div>
              <div className="chat-bubble chat-bubble--typing">
                <span /><span /><span />
              </div>
            </div>
          )}

          <div ref={bottomRef} />
        </div>

        {/* Quick prompts — shown only after auto-explain finishes */}
        {initDone && messages.length === 1 && !loading && (
          <div className="chat-quick-prompts">
            {QUICK_PROMPTS.map((q) => (
              <button key={q} className="chat-quick-btn" onClick={() => sendMessage(q)}>
                {q}
              </button>
            ))}
          </div>
        )}

        {/* Disclaimer */}
        <div className="chat-disclaimer">
          <AlertTriangle size={11} />
          {DISCLAIMER}
        </div>

        {/* Input area */}
        <div className="chat-input-area">
          <textarea
            ref={inputRef}
            id="chat-input"
            className="chat-input"
            placeholder="Ask a follow-up question…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            rows={1}
            disabled={loading || !initDone}
            aria-label="Type your question"
          />
          <button
            id="chat-send-btn"
            className={`chat-send-btn${input.trim() && !loading && initDone ? ' chat-send-btn--active' : ''}`}
            onClick={() => sendMessage()}
            disabled={!input.trim() || loading || !initDone}
            aria-label="Send message"
          >
            <Send size={15} />
          </button>
        </div>
      </div>
    </>
  )
}
