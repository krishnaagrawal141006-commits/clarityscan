import { MapPin, Ruler } from 'lucide-react'
import ConfidenceBar from './ConfidenceBar'

export default function FindingCard({ finding, index }) {
  const sizeStr = finding.size_mm
    ? `${finding.size_mm[0].toFixed(1)} × ${finding.size_mm[1].toFixed(1)} × ${finding.size_mm[2].toFixed(1)} mm`
    : 'Diffuse / Not measurable'

  return (
    <div className={`finding-card severity-${finding.severity} animate-in`} style={{ animationDelay: `${index * 80}ms` }}>
      <div className="finding-header">
        <span className="finding-label">{finding.label}</span>
        <span className={`severity-badge ${finding.severity}`}>
          {finding.severity}
        </span>
      </div>

      <p className="finding-desc">{finding.description}</p>

      <div className="finding-meta">
        <div className="finding-meta-row">
          <MapPin />
          <span className="finding-meta-label">Location:</span>
          <span className="finding-meta-value">{finding.location}</span>
        </div>
        <div className="finding-meta-row">
          <Ruler />
          <span className="finding-meta-label">Size:</span>
          <span className="finding-meta-value">{sizeStr}</span>
        </div>
      </div>

      <ConfidenceBar confidence={finding.confidence} />
    </div>
  )
}
