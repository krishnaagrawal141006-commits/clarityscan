import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FileText, Download, Eye } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import { getStudies, getReport } from '../services/api'
import { formatDistanceToNow } from 'date-fns'

export default function Reports() {
  const navigate = useNavigate()
  const [reports, setReports] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getStudies()
      .then(async (d) => {
        const analyzed = (d.studies || []).filter((s) => s.status === 'analyzed')
        // Fetch first few reports for preview
        const results = await Promise.allSettled(
          analyzed.map((s) => getReport(s.file_id))
        )
        const loaded = results
          .filter((r) => r.status === 'fulfilled')
          .map((r) => r.value)
        setReports(loaded)
      })
      .catch(() => setReports([]))
      .finally(() => setLoading(false))
  }, [])

  const handleDownload = (report) => {
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `clarityscan_report_${report.file_id}.json`
    a.click()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="workstation" style={{ background: 'var(--bg-base)' }}>
      <Topbar breadcrumbs={['ClarityScan', 'Reports']} />
      <div className="page-content">
        <div className="dashboard-header">
          <h1>Analysis Reports</h1>
          <p>{reports.length} completed AI-assisted reports</p>
        </div>

        {loading ? (
          <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
            <div className="loading-spinner" />
          </div>
        ) : reports.length === 0 ? (
          <div className="empty-state" style={{ padding: '80px 24px' }}>
            <FileText />
            <h3>No reports yet</h3>
            <p>Analyze a study to generate a structured AI report.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            {reports.map((r) => (
              <div key={r.file_id} className="card">
                <div style={{ padding: '16px 20px' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16 }}>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 6 }}>
                        <FileText size={16} style={{ color: 'var(--blue)', flexShrink: 0 }} />
                        <span style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)' }}>
                          {r.scan_type?.toUpperCase()} MRI — {r.metadata?.patient_id}
                        </span>
                        <span className="status-badge complete">Complete</span>
                      </div>
                      <p style={{ fontSize: 12, color: 'var(--text-muted)', marginBottom: 6, fontFamily: 'var(--font-mono)' }}>
                        {r.file_id} · {r.metadata?.accession_number}
                      </p>
                      <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
                        {r.summary?.slice(0, 180)}…
                      </p>
                      <div style={{ marginTop: 8, display: 'flex', gap: 12, fontSize: 11, color: 'var(--text-muted)' }}>
                        <span>{r.findings?.length || 0} findings</span>
                        <span>·</span>
                        <span>
                          {formatDistanceToNow(new Date(r.analysis_timestamp * 1000), { addSuffix: true })}
                        </span>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: 8, flexShrink: 0 }}>
                      <button className="btn btn-ghost btn-sm" onClick={() => navigate(`/workstation/${r.file_id}`)}>
                        <Eye /> View
                      </button>
                      <button className="btn btn-secondary btn-sm" onClick={() => handleDownload(r)}>
                        <Download /> Export
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
