import { useSearchParams } from 'react-router-dom'
import { useDespesas } from '../../hooks/cumplice/useDespesas'

export default function Despesas() {
  const [params] = useSearchParams()
  const temComprovante = params.get('temComprovante') ?? undefined

  const { despesas, loading, error } = useDespesas({ temComprovante })

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-4">Despesas</h1>

      {temComprovante === 'false' && (
        <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-2 text-sm text-amber-700 mb-4 flex items-center gap-2">
          <span>⚠️</span>
          <span>Exibindo apenas despesas <strong>sem comprovante</strong></span>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando despesas...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : despesas.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma despesa encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Descrição</th>
                <th className="pb-2 pr-4">Comprovante</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {despesas.map(d => (
                <tr key={d.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(d.data).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">{d.descricao}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${d.temComprovante ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {d.temComprovante ? 'Com comprovante' : 'Sem comprovante'}
                    </span>
                  </td>
                  <td className="py-2 text-right font-medium text-red-600">
                    R$ {Number(d.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
