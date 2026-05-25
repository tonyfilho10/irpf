import { STATUSES } from '../constants/statuses'

const ACESSO_LABEL = { senha: 'Senha', certificado: 'Certificado', nao_tem: '—' }

export function ClienteRow({ cliente, onStatusChange, onAbrirPainel }) {
  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3 text-sm text-gray-600 font-mono">{cliente.cpf}</td>
      <td className="px-4 py-3 text-sm font-medium text-gray-900">{cliente.nome}</td>
      <td className="px-4 py-3 text-sm text-gray-500">{ACESSO_LABEL[cliente.acesso_gov_br] ?? '—'}</td>
      <td className="px-4 py-3">
        <select
          value={cliente.status}
          onChange={e => onStatusChange(cliente.id, e.target.value)}
          className="text-sm border border-gray-200 rounded px-2 py-1 focus:outline-none focus:ring-2 focus:ring-blue-500"
        >
          {STATUSES.map(s => (
            <option key={s.key} value={s.key}>{s.label}</option>
          ))}
        </select>
      </td>
      <td className="px-4 py-3 text-sm text-gray-500">{cliente.profiles?.nome ?? '—'}</td>
      <td className="px-4 py-3">
        <button
          onClick={() => onAbrirPainel(cliente)}
          title="Ver detalhes"
          className="text-gray-400 hover:text-gray-700 text-xl leading-none font-bold"
        >
          ⋯
        </button>
      </td>
    </tr>
  )
}
