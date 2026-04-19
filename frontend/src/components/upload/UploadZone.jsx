import { useRef, useState, useCallback } from 'react'
import { Upload, X, CheckCircle, File } from 'lucide-react'

const FORMATS = ['.dcm', '.nii', '.nii.gz', '.png', '.jpg', '.jpeg']

export default function UploadZone({ onFileSelected, selectedFile }) {
  const [isDragOver, setIsDragOver] = useState(false)
  const inputRef = useRef(null)

  const handleFile = useCallback((file) => {
    if (!file) return
    onFileSelected(file)
  }, [onFileSelected])

  const handleDrop = useCallback((e) => {
    e.preventDefault()
    setIsDragOver(false)
    const file = e.dataTransfer.files[0]
    if (file) handleFile(file)
  }, [handleFile])

  const handleDragOver = (e) => {
    e.preventDefault()
    setIsDragOver(true)
  }

  const handleDragLeave = () => setIsDragOver(false)

  const handleChange = (e) => {
    const file = e.target.files[0]
    if (file) handleFile(file)
  }

  if (selectedFile) {
    return (
      <div className="upload-zone" style={{ cursor: 'default', padding: '28px 32px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
          <div className="upload-zone-icon" style={{ background: 'var(--green-glow)', borderColor: 'rgba(34,197,94,0.2)', margin: 0 }}>
            <CheckCircle style={{ color: 'var(--green)', width: 28, height: 28 }} />
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontSize: 14, fontWeight: 600, color: 'var(--text-primary)', marginBottom: 2, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
              {selectedFile.name}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>
              {(selectedFile.size / 1024).toFixed(1)} KB · Ready to upload
            </div>
          </div>
          <button
            className="btn btn-ghost btn-icon"
            onClick={() => onFileSelected(null)}
            title="Remove file"
          >
            <X />
          </button>
        </div>
      </div>
    )
  }

  return (
    <div
      className={`upload-zone ${isDragOver ? 'drag-over' : ''}`}
      onDrop={handleDrop}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onClick={() => inputRef.current?.click()}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && inputRef.current?.click()}
    >
      <input
        ref={inputRef}
        type="file"
        accept={FORMATS.join(',')}
        style={{ display: 'none' }}
        onChange={handleChange}
      />
      <div className="upload-zone-icon">
        <Upload />
      </div>
      <h3>Drop your scan file here</h3>
      <p>or click to browse your computer</p>
      <p style={{ fontSize: 11, marginTop: 4, opacity: 0.6 }}>Max file size: 500 MB</p>
      <div className="upload-zone-formats">
        {FORMATS.map((f) => (
          <span key={f} className="format-tag">{f}</span>
        ))}
      </div>
    </div>
  )
}
