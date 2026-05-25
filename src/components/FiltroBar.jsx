import { STATUSES } from '../constants/statuses'

export function FiltroBar({ busca, onBusca, statusFiltro, onStatusFiltro, responsaveis, responsavelFiltro, onResponsavelFiltro }) {
  return (
    <div className="flex flex-wrap gap-3 mb-4">
      <input
        type="text"
        placeholder="Buscar por nome ou CPF..."
        value={busca}
        onChange={e => onBusca(e.target.value)}
        className="flex-1 min-w-48 px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      />
      <select
        value={statusFiltro}
        onChange={e => onStatusFiltro(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Todos os status</option>
        {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
      </select>
      <select
        value={responsavelFiltro}
        onChange={e => onResponsavelFiltro(e.target.value)}
        className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
      >
        <option value="">Todos os responsáveis</option>
        {responsaveis.map(r => <option key={r.id} value={r.id}>{r.nome}</option>)}
      </select>
    </div>
  )
}
