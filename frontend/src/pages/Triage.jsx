import { useState, useEffect, useCallback, useRef } from 'react'
import { Siren, Activity, Clock, Globe } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import TriageForm from '../components/triage/TriageForm'
import TriageCard from '../components/triage/TriageCard'
import PatientQueue from '../components/triage/PatientQueue'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import { assessPatient, getPatients, dischargePatient, clearAllPatients } from '../services/triageService'
import { useTranslations } from '../context/LanguageContext'

// Live clock component
function LiveClock() {
  const [time, setTime] = useState(new Date())
  useEffect(() => {
    const iv = setInterval(() => setTime(new Date()), 1000)
    return () => clearInterval(iv)
  }, [])
  return (
    <div className="triage-live-clock">
      <Clock size={13} />
      {time.toLocaleTimeString()}
    </div>
  )
}

export default function Triage() {
  const [patients, setPatients] = useState([])
  const [latestResult, setLatestResult] = useState(null)
  const [loading, setLoading] = useState(false)
  const [queueLoading, setQueueLoading] = useState(false)
  const [error, setError] = useState(null)
  const resultRef = useRef(null)

  const { translated } = useTranslations({
    pageTitle: 'Emergency Triage',
    pageSubtitle: 'AI-powered patient risk assessment',
    formTitle: 'New Patient Intake',
    queueTitle: 'Patient Queue',
    resultTitle: 'Triage Result',
  })

  // Load queue on mount
  const loadQueue = useCallback(async () => {
    setQueueLoading(true)
    try {
      const data = await getPatients()
      setPatients(data)
    } catch (e) {
      console.error('Queue load error:', e)
    } finally {
      setQueueLoading(false)
    }
  }, [])

  useEffect(() => {
    loadQueue()
    // Auto-refresh queue every 30 seconds
    const iv = setInterval(loadQueue, 30000)
    return () => clearInterval(iv)
  }, [loadQueue])

  const handleAssess = async (patientData) => {
    setLoading(true)
    setError(null)
    setLatestResult(null)
    try {
      const result = await assessPatient(patientData)
      setLatestResult(result)
      setPatients(prev => {
        const exists = prev.find(p => p.patient_id === result.patient_id)
        if (exists) return prev
        return [result, ...prev]
      })
      // Scroll to result
      setTimeout(() => {
        resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
      }, 100)
    } catch (e) {
      setError(e.message || 'Assessment failed. Please try again.')
    } finally {
      setLoading(false)
    }
  }

  const handleDischarge = async (patientId) => {
    try {
      await dischargePatient(patientId)
      setPatients(prev => prev.filter(p => p.patient_id !== patientId))
      if (latestResult?.patient_id === patientId) setLatestResult(null)
    } catch (e) {
      console.error('Discharge error:', e)
    }
  }

  const handleClearAll = async () => {
    try {
      await clearAllPatients()
      setPatients([])
      setLatestResult(null)
    } catch (e) {
      console.error('Clear error:', e)
    }
  }

  const redCount = patients.filter(p => p.triage_level === 'RED').length
  const orangeCount = patients.filter(p => p.triage_level === 'ORANGE').length
  const criticalCount = redCount + orangeCount

  return (
    <div className="triage-page">
      <Topbar
        breadcrumbs={['ClarityScan', 'Emergency Triage']}
        meta={[
          { label: 'Patients Waiting', value: patients.length },
          { label: 'Critical', value: criticalCount },
        ]}
        actions={<LiveClock />}
      />

      <div className="triage-layout">
        {/* ── Left: Form + Result ───────────────────────── */}
        <div className="triage-left">
          {/* Form card */}
          <div className="triage-section-card">
            <div className="triage-section-header">
              <div className="triage-section-title">
                <div className="triage-section-icon">
                  <Activity size={15} />
                </div>
                {translated.formTitle}
              </div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <Globe size={13} style={{ color: 'var(--teal)' }} />
                <LanguageSwitcher />
              </div>
            </div>
            <TriageForm onSubmit={handleAssess} loading={loading} />
          </div>

          {/* Error state */}
          {error && (
            <div className="triage-error-banner" id="triage-error-banner">
              ⚠️ {error}
            </div>
          )}

          {/* Latest Result */}
          {latestResult && (
            <div ref={resultRef} className="triage-result-wrapper">
              <div className="triage-section-header" style={{ marginBottom: 12 }}>
                <div className="triage-section-title" style={{ color: 'var(--text-primary)' }}>
                  <Siren size={15} style={{ color: 'var(--red)' }} />
                  {translated.resultTitle}
                </div>
              </div>
              <TriageCard
                patient={latestResult}
                onDischarge={handleDischarge}
                compact={false}
              />
            </div>
          )}
        </div>

        {/* ── Right: Queue ─────────────────────────────── */}
        <div className="triage-right">
          <PatientQueue
            patients={patients}
            onDischarge={handleDischarge}
            onClearAll={handleClearAll}
            onRefresh={loadQueue}
            loading={queueLoading}
          />
        </div>
      </div>
    </div>
  )
}
