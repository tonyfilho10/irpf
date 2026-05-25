import { STATUS_MAP } from '../constants/statuses'

export function CardResumo({ statusKey, count, onClick, ativo }) {
  const s = STATUS_MAP[statusKey]
  if (!s) return null
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center p-3 rounded-lg border-2 transition-all w-full
        ${ativo ? 'border-blue-500 shadow-md' : 'border-gray-200 hover:border-gray-300'}
        ${s.color}`}
    >
      <span className="text-2xl font-bold">{count}</span>
      <span className="text-xs text-center mt-1 font-medium leading-tight">{s.label}</span>
    </button>
  )
}
