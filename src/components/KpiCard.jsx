import { Link } from 'react-router-dom'

const COR_MAP = {
  indigo: { bg: 'bg-indigo-50', text: 'text-indigo-700', border: 'border-indigo-100' },
  amber:  { bg: 'bg-amber-50',  text: 'text-amber-700',  border: 'border-amber-100'  },
  red:    { bg: 'bg-red-50',    text: 'text-red-700',    border: 'border-red-100'    },
  green:  { bg: 'bg-green-50',  text: 'text-green-700',  border: 'border-green-100'  },
}

export default function KpiCard({ titulo, valor, descricao, href, cor = 'indigo', loading = false }) {
  const c = COR_MAP[cor] ?? COR_MAP.indigo

  const inner = (
    <div
      className={`rounded-xl border ${c.border} ${c.bg} p-4 transition-shadow ${href ? 'hover:shadow-sm cursor-pointer' : ''}`}
    >
      <p className="text-xs font-medium text-gray-500 uppercase tracking-wider">{titulo}</p>
      {loading ? (
        <div className="mt-1 h-7 w-24 bg-gray-200 rounded animate-pulse" />
      ) : (
        <p className={`mt-1 text-2xl font-bold ${c.text}`}>{valor}</p>
      )}
      {descricao && <p className="mt-1 text-xs text-gray-400">{descricao}</p>}
    </div>
  )

  return href ? <Link to={href}>{inner}</Link> : inner
}
