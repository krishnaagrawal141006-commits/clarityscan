import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { LayoutDashboard, FolderOpen, AlertCircle, CheckCircle2, Clock, TrendingUp, Upload, MessageSquare } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import DataCard from '../components/common/DataCard'
import StatusBadge from '../components/common/StatusBadge'
import PatientChatModal from '../components/common/PatientChatModal'
import { getStudies } from '../services/api'
import { useTranslations } from '../context/LanguageContext'
import { formatDistanceToNow } from 'date-fns'

export default function Dashboard() {
  const navigate = useNavigate()
  const [studies, setStudies] = useState([])
  const [loading, setLoading] = useState(true)
  const [chatPatient, setChatPatient] = useState(null)

  const { translated: tx } = useTranslations({
    title: 'Radiology Dashboard',
    subtitle: "Welcome back. Here's your workstation overview.",
    totalStudies: 'Total Studies',
    allTime: 'All time',
    analyzed: 'Analyzed',
    pendingReview: 'Pending Review',
    awaitingAnalysis: 'Awaiting analysis',
    todayUploads: "Today's Uploads",
    newSession: 'New this session',
    recentStudies: 'Recent Studies',
    viewAll: 'View All →',
    noStudies: 'No studies yet',
    noStudiesSub: 'Upload your first MRI scan to get started.',
    uploadScan: 'Upload Scan',
    newStudy: 'New Study',
    patientId: 'Patient ID',
    accession: 'Accession',
    filename: 'Filename',
    studyDate: 'Study Date',
    uploaded: 'Uploaded',
    status: 'Status',
    open: 'Open →',
    complete: 'complete',
  })

  useEffect(() => {
    getStudies()
      .then((data) => setStudies(data.studies || []))
      .catch(() => setStudies([]))
      .finally(() => setLoading(false))
  }, [])

  const total = studies.length
  const analyzed = studies.filter((s) => s.status === 'analyzed').length
  const pending = studies.filter((s) => s.status === 'uploaded').length
  const today = studies.filter((s) => {
    const d = new Date(s.upload_timestamp * 1000)
    return d.toDateString() === new Date().toDateString()
  }).length

  return (
    <div className="workstation" style={{ background: 'var(--bg-base)' }}>
      <Topbar
        breadcrumbs={['ClarityScan', tx.title]}
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/upload')}>
            <Upload /> {tx.newStudy}
          </button>
        }
      />
      <div className="page-content">
        <div className="dashboard-header">
          <h1>{tx.title}</h1>
          <p>{tx.subtitle}</p>
        </div>

        <div className="stats-grid">
          <DataCard
            accent="var(--blue)"
            icon={FolderOpen}
            value={total}
            label={tx.totalStudies}
            subtext={tx.allTime}
            subtextColor="var(--text-muted)"
          />
          <DataCard
            accent="var(--green)"
            icon={CheckCircle2}
            value={analyzed}
            label={tx.analyzed}
            subtext={total > 0 ? `${Math.round((analyzed/total)*100)}% ${tx.complete}` : `0% ${tx.complete}`}
            subtextColor="var(--green)"
          />
          <DataCard
            accent="var(--yellow)"
            icon={Clock}
            value={pending}
            label={tx.pendingReview}
            subtext={tx.awaitingAnalysis}
            subtextColor="var(--yellow)"
          />
          <DataCard
            accent="var(--purple)"
            icon={TrendingUp}
            value={today}
            label={tx.todayUploads}
            subtext={tx.newSession}
            subtextColor="var(--purple)"
          />
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title">
              <FolderOpen /> {tx.recentStudies}
            </div>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/studies')}>
              {tx.viewAll}
            </button>
          </div>

          {loading ? (
            <div style={{ padding: 32, display: 'flex', justifyContent: 'center' }}>
              <div className="loading-spinner" />
            </div>
          ) : studies.length === 0 ? (
            <div className="empty-state" style={{ padding: '40px 24px' }}>
              <FolderOpen />
              <h3>{tx.noStudies}</h3>
              <p>{tx.noStudiesSub}</p>
              <button className="btn btn-primary" onClick={() => navigate('/upload')}>
                <Upload /> {tx.uploadScan}
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>{tx.patientId}</th>
                  <th>{tx.accession}</th>
                  <th>{tx.filename}</th>
                  <th>{tx.studyDate}</th>
                  <th>{tx.uploaded}</th>
                  <th>{tx.status}</th>
                  <th>Chat</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {studies.slice(0, 8).map((s) => (
                  <tr key={s.file_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/workstation/${s.file_id}`)}>
                    <td className="cell-primary cell-mono">{s.patient_id}</td>
                    <td className="cell-mono">{s.accession_number}</td>
                    <td className="cell-primary" style={{ maxWidth: 200, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{s.original_filename}</td>
                    <td>{s.study_date}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {formatDistanceToNow(new Date(s.upload_timestamp * 1000), { addSuffix: true })}
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <button
                        className="btn-chat"
                        id={`chat-btn-${s.file_id}`}
                        onClick={(e) => { e.stopPropagation(); setChatPatient(s) }}
                        title="Chat about this patient"
                      >
                        <MessageSquare /> Chat
                      </button>
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/workstation/${s.file_id}`) }}>
                        {tx.open}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Patient Chat Modal */}
      {chatPatient && (
        <PatientChatModal
          patient={chatPatient}
          onClose={() => setChatPatient(null)}
        />
      )}
    </div>
  )
}
