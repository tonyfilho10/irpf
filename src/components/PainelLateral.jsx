import { useEffect, useState } from 'react'
import { STATUS_MAP } from '../constants/statuses'

export function PainelLateral({ cliente, onFechar, onUpdateObservacoes, fetchHistorico }) {
  const [historico, setHistorico] = useState([])
  const [obs, setObs] = useState('')
  const [salvando, setSalvando] = useState(false)

  useEffect(() => {
    if (!cliente) return
    setObs(cliente.observacoes ?? '')
    fetchHistorico(cliente.id).then(setHistorico)
  }, [cliente])

  if (!cliente) return null

  async function handleSalvar() {
    setSalvando(true)
    await onUpdateObservacoes(cliente.id, obs)
    setSalvando(false)
  }

  return (
    <div className="fixed inset-y-0 right-0 w-96 bg-white shadow-xl border-l border-gray-200 flex flex-col z-50">
      <div className="flex items-center justify-between px-6 py-4 border-b border-gray-200">
        <h2 className="text-lg font-semibold text-gray-900 truncate">{cliente.nome}</h2>
        <button onClick={onFechar} className="text-gray-400 hover:text-gray-600 text-2xl leading-none">×</button>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">
        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">CPF</p>
          <p className="text-sm font-mono text-gray-800">{cliente.cpf}</p>
        </div>

        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-2">Observações</p>
          <textarea
            value={obs}
            onChange={e => setObs(e.target.value)}
            rows={4}
            className="w-full text-sm border border-gray-300 rounded px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
          />
          <button
            onClick={handleSalvar}
            disabled={salvando}
            className="mt-2 px-4 py-1.5 bg-blue-600 text-white text-sm rounded hover:bg-blue-700 disabled:opacity-50"
          >
            {salvando ? 'Salvando...' : 'Salvar'}
          </button>
        </div>

        <div>
          <p className="text-xs text-gray-500 uppercase tracking-wide mb-3">Histórico de Status</p>
          {historico.length === 0 && (
            <p className="text-sm text-gray-400">Nenhuma alteração registrada.</p>
          )}
          <ul className="space-y-3">
            {historico.map(h => (
              <li key={h.id} className="text-sm border-l-2 border-gray-200 pl-3">
                <p className="text-gray-900 font-medium">{STATUS_MAP[h.status_novo]?.label}</p>
                {h.status_anterior && (
                  <p className="text-gray-400 text-xs">de: {STATUS_MAP[h.status_anterior]?.label}</p>
                )}
                <p className="text-gray-500 text-xs mt-0.5">
                  {h.profiles?.nome} ·{' '}
                  {new Date(h.created_at).toLocaleDateString('pt-BR', {
                    day: '2-digit', month: '2-digit', year: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                </p>
                {h.observacao && <p className="text-gray-600 text-xs mt-1 italic">{h.observacao}</p>}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  )
}
