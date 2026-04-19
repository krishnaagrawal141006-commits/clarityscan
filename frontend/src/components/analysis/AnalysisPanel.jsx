import { useState } from 'react'
import { Brain, AlertTriangle, FileText, ClipboardCheck, Download, CheckCircle, Stethoscope } from 'lucide-react'
import FindingCard from './FindingCard'
import PatientReport from './PatientReport'
import ImpressionAnalysis from './ImpressionAnalysis'
import useStore from '../../store/useStore'
import { useTranslations } from '../../context/LanguageContext'

export default function AnalysisPanel({ onAnalyze, scanType, fileId }) {
  const analysisResult = useStore((s) => s.analysisResult)
  const isAnalyzing = useStore((s) => s.isAnalyzing)
  const analysisError = useStore((s) => s.analysisError)

  // Tab state: 'findings' | 'patient'
  const [activeTab, setActiveTab] = useState('findings')

  const { translated: tx } = useTranslations({
    aiAnalysis: 'AI Analysis',
    complete: 'Complete',
    runningVista: 'Running VISTA-3D segmentation…',
    vitaMayTake: 'This may take a few moments',
    disclaimer: 'AI-assisted only. Clinical review required before diagnostic use.',
    summary: 'Summary',
    impression: 'Impression',
    exportReport: 'Export Report',
    approveSign: 'Approve & Sign',
    runAnalysis: 'Run Analysis',
    noAnalysis: 'No Analysis Yet',
    noAnalysisSub: 'Upload a scan and click "Run Analysis" to begin AI-assisted segmentation.',
    findings: 'Findings',
    tabFindings: 'Technical',
    tabPatient: 'Patient View',
  })

  const handleExport = () => {
    if (!analysisResult) return
    const blob = new Blob([JSON.stringify(analysisResult, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `clarityscan_report_${analysisResult.file_id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="analysis-panel">
      {/* Header */}
      <div className="analysis-panel-header">
        <div className="analysis-panel-title">
          <Brain />
          {tx.aiAnalysis}
        </div>
        {analysisResult && (
          <span className="status-badge complete">{tx.complete}</span>
        )}
      </div>

      {/* Tabs — only show when there are results */}
      {analysisResult && !isAnalyzing && (
        <div style={{
          display: 'flex',
          borderBottom: '1px solid var(--border-subtle)',
          background: 'var(--bg-panel)',
          flexShrink: 0,
        }}>
          {[
            { id: 'findings', label: tx.tabFindings, icon: Brain },
            { id: 'patient', label: tx.tabPatient, icon: Stethoscope },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              style={{
                flex: 1,
                padding: '10px 12px',
                background: 'transparent',
                border: 'none',
                borderBottom: activeTab === id
                  ? '2px solid var(--blue)'
                  : '2px solid transparent',
                cursor: 'pointer',
                fontSize: 12,
                fontWeight: activeTab === id ? 600 : 400,
                color: activeTab === id ? 'var(--blue)' : 'var(--text-muted)',
                fontFamily: 'var(--font-sans)',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 6,
                transition: 'all 0.15s ease',
              }}
            >
              <Icon size={12} />
              {label}
            </button>
          ))}
        </div>
      )}

      {/* Body */}
      <div className="analysis-panel-body">
        {isAnalyzing && (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '40px 16px', gap: 16 }}>
            <div className="loading-spinner" style={{ width: 32, height: 32, borderWidth: 3 }} />
            <p style={{ fontSize: 13, color: 'var(--text-muted)', textAlign: 'center' }}>
              {tx.runningVista}
            </p>
            <p style={{ fontSize: 11, color: 'var(--text-muted)', textAlign: 'center' }}>
              {tx.vitaMayTake}
            </p>
          </div>
        )}

        {analysisError && !isAnalyzing && (
          <div style={{ padding: 12 }}>
            <div className="disclaimer-banner" style={{ background: 'var(--red-glow)', borderColor: 'rgba(239,68,68,0.3)' }}>
              <AlertTriangle />
              <p style={{ color: 'var(--red-light)' }}>{analysisError}</p>
            </div>
          </div>
        )}

        {analysisResult && !isAnalyzing && (
          <>
            {/* ── Tab: Technical Findings ── */}
            {activeTab === 'findings' && (
              <div>
                {/* Disclaimer */}
                <div className="disclaimer-banner">
                  <AlertTriangle />
                  <p>{tx.disclaimer}</p>
                </div>

                {/* NVIDIA VISTA-3D engine badge */}
                <div style={{
                  display: 'flex', alignItems: 'center', gap: 8,
                  marginBottom: 10, padding: '6px 10px',
                  background: analysisResult.engine === 'vista3d-real'
                    ? 'rgba(118,185,0,0.06)' : 'rgba(59,130,246,0.06)',
                  border: `1px solid ${analysisResult.engine === 'vista3d-real'
                    ? 'rgba(118,185,0,0.2)' : 'rgba(59,130,246,0.15)'}`,
                  borderRadius: 6,
                }}>
                  <span style={{
                    fontSize: 9, fontWeight: 800, letterSpacing: '0.4px',
                    color: analysisResult.engine === 'vista3d-real' ? '#76b900' : 'var(--blue)',
                    background: analysisResult.engine === 'vista3d-real'
                      ? 'rgba(118,185,0,0.12)' : 'rgba(59,130,246,0.12)',
                    border: `1px solid ${analysisResult.engine === 'vista3d-real'
                      ? 'rgba(118,185,0,0.3)' : 'rgba(59,130,246,0.3)'}`,
                    borderRadius: 3, padding: '2px 5px',
                  }}>
                    {analysisResult.engine === 'vista3d-real' ? '⚡ NVIDIA VISTA-3D' : '🔧 VISTA-3D Preview'}
                  </span>
                  <span style={{ fontSize: 10, color: 'var(--text-muted)', flex: 1 }}>
                    {analysisResult.engine === 'vista3d-real'
                      ? 'Real NIfTI segmentation via NVIDIA NIM'
                      : 'Upload a .nii or .nii.gz file for real VISTA-3D segmentation'}
                  </span>
                </div>

                {/* Summary */}
                <div className="summary-block">
                  <div className="summary-block-title">
                    <FileText /> {tx.summary}
                  </div>
                  <p>{analysisResult.summary}</p>
                </div>

                {/* Findings */}
                <div style={{ marginBottom: 8 }}>
                  <div style={{
                    fontSize: 10, fontWeight: 600, letterSpacing: '0.8px',
                    textTransform: 'uppercase', color: 'var(--text-muted)', marginBottom: 8,
                  }}>
                    {tx.findings} ({analysisResult.findings?.length || 0})
                  </div>
                  {(analysisResult.findings || []).map((f, i) => (
                    <FindingCard key={f.segment_id || i} finding={f} index={i} />
                  ))}
                </div>

                {/* Impression */}
                <div className="summary-block">
                  <div className="summary-block-title">
                    <ClipboardCheck /> {tx.impression}
                  </div>
                  <p className="impression-text">{analysisResult.impression}</p>
                </div>

                {/* ── AI Plain-Language Analysis (below Impression) ── */}
                <ImpressionAnalysis
                  impression={analysisResult.impression}
                  findings={analysisResult.findings || []}
                  scanType={analysisResult.scan_type || scanType}
                />
              </div>
            )}

            {/* ── Tab: Patient Report ── */}
            {activeTab === 'patient' && (
              <div style={{ margin: '-16px', height: 'calc(100% + 32px)' }}>
                <PatientReport
                  fileId={analysisResult.file_id || fileId}
                  scanType={analysisResult.scan_type || scanType}
                  findings={analysisResult.findings || []}
                />
              </div>
            )}
          </>
        )}

        {!analysisResult && !isAnalyzing && !analysisError && (
          <div className="empty-state">
            <Brain />
            <h3>{tx.noAnalysis}</h3>
            <p>{tx.noAnalysisSub}</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="analysis-panel-footer">
        {analysisResult && activeTab === 'findings' && (
          <>
            <button className="btn btn-success" onClick={handleExport}>
              <Download /> {tx.exportReport}
            </button>
            <button className="btn btn-secondary">
              <CheckCircle /> {tx.approveSign}
            </button>
          </>
        )}
        {!analysisResult && !isAnalyzing && (
          <button
            className="btn btn-primary"
            onClick={onAnalyze}
            disabled={isAnalyzing}
          >
            <Brain /> {tx.runAnalysis}
          </button>
        )}
      </div>
    </div>
  )
}
