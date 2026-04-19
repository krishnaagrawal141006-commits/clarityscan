import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { FolderOpen, Upload, MessageSquare } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import StatusBadge from '../components/common/StatusBadge'
import PatientChatModal from '../components/common/PatientChatModal'
import { getStudies } from '../services/api'
import { formatDistanceToNow } from 'date-fns'

export default function Studies() {
  const navigate = useNavigate()
  const [studies, setStudies] = useState([])
  const [loading, setLoading] = useState(true)
  const [chatPatient, setChatPatient] = useState(null)

  useEffect(() => {
    getStudies()
      .then((d) => setStudies(d.studies || []))
      .catch(() => setStudies([]))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="workstation" style={{ background: 'var(--bg-base)' }}>
      <Topbar
        breadcrumbs={['ClarityScan', 'Studies']}
        actions={
          <button className="btn btn-primary" onClick={() => navigate('/upload')}>
            <Upload /> New Study
          </button>
        }
      />
      <div className="page-content">
        <div className="dashboard-header">
          <h1>All Studies</h1>
          <p>{studies.length} total studies in the system</p>
        </div>

        <div className="card">
          <div className="card-header">
            <div className="card-title"><FolderOpen /> Study Archive</div>
          </div>

          {loading ? (
            <div style={{ padding: 40, display: 'flex', justifyContent: 'center' }}>
              <div className="loading-spinner" />
            </div>
          ) : studies.length === 0 ? (
            <div className="empty-state">
              <FolderOpen />
              <h3>No studies found</h3>
              <p>Upload your first MRI scan to populate the archive.</p>
              <button className="btn btn-primary" onClick={() => navigate('/upload')}>
                <Upload /> Upload Scan
              </button>
            </div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Patient ID</th>
                  <th>Accession #</th>
                  <th>File</th>
                  <th>Size</th>
                  <th>Study Date</th>
                  <th>Uploaded</th>
                  <th>Status</th>
                  <th>Chat</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {studies.map((s) => (
                  <tr key={s.file_id} style={{ cursor: 'pointer' }} onClick={() => navigate(`/workstation/${s.file_id}`)}>
                    <td className="cell-primary cell-mono">{s.patient_id}</td>
                    <td className="cell-mono">{s.accession_number}</td>
                    <td style={{ maxWidth: 220, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }} className="cell-primary">
                      {s.original_filename}
                    </td>
                    <td className="cell-mono">{(s.size_bytes / 1024).toFixed(0)} KB</td>
                    <td>{s.study_date}</td>
                    <td style={{ color: 'var(--text-muted)', fontSize: 12 }}>
                      {formatDistanceToNow(new Date(s.upload_timestamp * 1000), { addSuffix: true })}
                    </td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <button
                        className="btn-chat"
                        id={`studies-chat-btn-${s.file_id}`}
                        onClick={(e) => { e.stopPropagation(); setChatPatient(s) }}
                        title="Chat about this patient"
                      >
                        <MessageSquare /> Chat
                      </button>
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-sm" onClick={(e) => { e.stopPropagation(); navigate(`/workstation/${s.file_id}`) }}>
                        Open →
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {chatPatient && (
        <PatientChatModal
          patient={chatPatient}
          onClose={() => setChatPatient(null)}
        />
      )}
    </div>
  )
}
