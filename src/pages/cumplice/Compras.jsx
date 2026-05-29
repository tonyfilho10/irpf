import { useSearchParams } from 'react-router-dom'
import { useCompras } from '../../hooks/cumplice/useCompras'

export default function Compras() {
  const [params] = useSearchParams()
  const temNota = params.get('temNota') ?? undefined

  const { compras, loading, error } = useCompras({ temNota })

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-4">Compras</h1>

      {temNota === 'false' && (
        <div className="bg-amber-50 border border-amber-100 rounded-lg px-4 py-2 text-sm text-amber-700 mb-4 flex items-center gap-2">
          <span>⚠️</span>
          <span>Exibindo apenas compras <strong>sem nota fiscal</strong></span>
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando compras...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : compras.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma compra encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Fornecedor</th>
                <th className="pb-2 pr-4">Nota</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {compras.map(c => (
                <tr key={c.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(c.data).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">{c.fornecedor}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${c.temNota ? 'bg-green-100 text-green-700' : 'bg-amber-100 text-amber-700'}`}>
                      {c.temNota ? 'Com nota' : 'Sem nota'}
                    </span>
                  </td>
                  <td className="py-2 text-right font-medium">
                    R$ {Number(c.valor).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
