import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Brain, Bone, Activity, ArrowRight } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import UploadZone from '../components/upload/UploadZone'
import { uploadScan } from '../services/api'
import useStore from '../store/useStore'

const SCAN_TYPES = [
  {
    id: 'brain',
    label: 'Brain MRI',
    desc: 'Cranial segmentation & tumor detection',
    icon: Brain,
    cls: 'scan-brain',
  },
  {
    id: 'spine',
    label: 'Spine MRI',
    desc: 'Disc herniation & stenosis analysis',
    icon: Activity,
    cls: 'scan-spine',
  },
  {
    id: 'knee',
    label: 'Knee MRI',
    desc: 'Meniscus, ligament & cartilage',
    icon: Bone,
    cls: 'scan-knee',
  },
  {
    id: 'abdomen',
    label: 'Abdomen MRI',
    desc: 'Hepatic, splenic & organ lesions',
    icon: Activity,
    cls: 'scan-abdomen',
  },
]

export default function UploadPage() {
  const navigate = useNavigate()
  const setCurrentStudy = useStore((s) => s.setCurrentStudy)
  const setAnalysisResult = useStore((s) => s.setAnalysisResult)

  const [selectedFile, setSelectedFile] = useState(null)
  const [scanType, setScanType] = useState('brain')
  const [isUploading, setIsUploading] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState(null)

  const handleUpload = async () => {
    if (!selectedFile) return
    setIsUploading(true)
    setError(null)
    setProgress(20)

    try {
      // Simulate progress
      const timer = setInterval(() => setProgress((p) => Math.min(90, p + 10)), 200)
      const study = await uploadScan(selectedFile)
      clearInterval(timer)
      setProgress(100)
      study.scanType = scanType
      setCurrentStudy(study)
      setAnalysisResult(null)
      setTimeout(() => navigate(`/workstation/${study.file_id}`), 400)
    } catch (e) {
      setError(e.message)
      setIsUploading(false)
      setProgress(0)
    }
  }

  return (
    <div className="workstation" style={{ background: 'var(--bg-base)' }}>
      <Topbar breadcrumbs={['ClarityScan', 'New Study']} />
      <div className="page-content">
        <div className="upload-page">
          <h1>Upload New Study</h1>
          <p>Upload a DICOM, NIfTI, or image file to begin AI-assisted MRI analysis.</p>

          <UploadZone onFileSelected={setSelectedFile} selectedFile={selectedFile} />

          {selectedFile && (
            <div style={{ marginTop: 24 }}>
              <div style={{ fontSize: 12, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.6px', color: 'var(--text-muted)', marginBottom: 10 }}>
                Select Scan Type
              </div>
              <div className="scan-type-grid">
                {SCAN_TYPES.map((t) => (
                  <div
                    key={t.id}
                    className={`scan-type-card ${t.cls} ${scanType === t.id ? 'selected' : ''}`}
                    onClick={() => setScanType(t.id)}
                  >
                    <div className="scan-type-icon">
                      <t.icon />
                    </div>
                    <div className="scan-type-info">
                      <h3>{t.label}</h3>
                      <p>{t.desc}</p>
                    </div>
                  </div>
                ))}
              </div>

              {error && (
                <div className="disclaimer-banner" style={{ marginTop: 16, background: 'var(--red-glow)', borderColor: 'rgba(239,68,68,0.3)' }}>
                  <p style={{ color: 'var(--red-light)' }}>{error}</p>
                </div>
              )}

              {isUploading && (
                <div className="upload-progress" style={{ marginTop: 16 }}>
                  <div style={{ fontSize: 13, color: 'var(--text-secondary)', marginBottom: 6 }}>
                    {progress < 100 ? 'Uploading scan…' : 'Upload complete! Redirecting…'}
                  </div>
                  <div className="upload-progress-bar">
                    <div className="upload-progress-fill" style={{ width: `${progress}%` }} />
                  </div>
                </div>
              )}

              {!isUploading && (
                <button
                  className="btn btn-primary btn-lg"
                  style={{ marginTop: 20, width: '100%', justifyContent: 'center' }}
                  onClick={handleUpload}
                  disabled={isUploading}
                >
                  Upload & Open in Workstation <ArrowRight />
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
