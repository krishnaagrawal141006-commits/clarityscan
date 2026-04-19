export default function StatusBadge({ status }) {
  const normalized = (status || 'pending').toLowerCase()
  const labels = {
    pending: 'Pending',
    processing: 'Processing',
    complete: 'Complete',
    analyzed: 'Analyzed',
    error: 'Error',
    uploaded: 'Uploaded',
  }
  const cls = normalized === 'analyzed' ? 'complete' : normalized
  return (
    <span className={`status-badge ${cls}`}>
      {labels[normalized] || status}
    </span>
  )
}
