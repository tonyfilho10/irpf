import { STATUS_MAP } from '../constants/statuses'

export function StatusBadge({ status }) {
  const s = STATUS_MAP[status]
  if (!s) return null
  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${s.color}`}>
      {s.label}
    </span>
  )
}
