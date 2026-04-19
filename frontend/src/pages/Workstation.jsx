import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { Download, Brain, ArrowLeft } from 'lucide-react'
import Topbar from '../components/layout/Topbar'
import ViewerCanvas from '../components/viewer/ViewerCanvas'
import AnalysisPanel from '../components/analysis/AnalysisPanel'
import useStore from '../store/useStore'
import { getReport, analyzeScan, getScanImageUrl } from '../services/api'

export default function Workstation() {
  const { fileId } = useParams()
  const navigate = useNavigate()
  const {
    currentStudy, setCurrentStudy,
    analysisResult, setAnalysisResult,
    isAnalyzing, setIsAnalyzing,
    analysisError, setAnalysisError,
    resetViewer,
  } = useStore()

  const [imageUrl, setImageUrl] = useState(null)

  // Load study metadata + try loading existing report
  useEffect(() => {
    if (!fileId) return
    resetViewer()
    setAnalysisError(null)

    // Attempt to load existing report
    getReport(fileId)
      .then((report) => {
        setAnalysisResult(report)
        if (!currentStudy) {
          setCurrentStudy(report.metadata)
        }
        const ext = report.metadata?.extension || '.jpg'
        setImageUrl(getScanImageUrl(fileId, ext))
      })
      .catch(() => {
        // No report yet — that's fine, wait for user to trigger analysis
        if (currentStudy?.extension) {
          setImageUrl(getScanImageUrl(fileId, currentStudy.extension))
        }
      })
  }, [fileId])

  const handleAnalyze = async () => {
    if (!fileId) return
    setIsAnalyzing(true)
    setAnalysisError(null)
    setAnalysisResult(null)

    try {
      const scanType = currentStudy?.scanType || 'brain'
      const result = await analyzeScan(fileId, scanType)
      setAnalysisResult(result)
    } catch (e) {
      setAnalysisError(e.message)
    } finally {
      setIsAnalyzing(false)
    }
  }

  const study = currentStudy
  const status = analysisResult ? 'analyzed' : isAnalyzing ? 'processing' : study ? 'uploaded' : 'pending'

  const meta = study
    ? [
        { label: 'Patient', value: study.patient_id || '—' },
        { label: 'Accession', value: study.accession_number || '—' },
        { label: 'Date', value: study.study_date || '—' },
        { label: 'Modality', value: study.modality || 'MRI' },
      ]
    : []

  return (
    <div className="workstation">
      <Topbar
        breadcrumbs={['ClarityScan', 'Workstation', fileId?.slice(0, 8) + '…']}
        meta={meta}
        status={status}
        actions={
          <>
            <button className="btn btn-ghost btn-sm" onClick={() => navigate('/')}>
              <ArrowLeft /> Dashboard
            </button>
          </>
        }
      />

      <div className="workstation-body">
        <div className="workstation-viewer">
          <ViewerCanvas imageUrl={imageUrl} />
        </div>
        <AnalysisPanel
          onAnalyze={handleAnalyze}
          fileId={fileId}
          scanType={currentStudy?.scanType || 'brain'}
        />
      </div>
    </div>
  )
}
