import { useSearchParams } from 'react-router-dom'
import { useBanco } from '../../hooks/cumplice/useBanco'

export default function Banco() {
  const [params] = useSearchParams()
  const tipo = params.get('tipo') ?? undefined
  const nfeId = params.get('nfeId') ?? undefined

  const { transacoes, loading, error } = useBanco({ tipo, nfeId })

  const filtroAtivo = tipo || nfeId

  return (
    <div className="p-6">
      <h1 className="text-xl font-semibold text-gray-800 mb-2">Transações Bancárias</h1>

      {filtroAtivo && (
        <div className="flex items-center gap-2 mb-4">
          {tipo && (
            <span className="text-xs bg-indigo-50 text-indigo-600 border border-indigo-100 px-2 py-1 rounded-full">
              tipo: {tipo}
            </span>
          )}
          {nfeId === 'null' && (
            <span className="text-xs bg-red-50 text-red-600 border border-red-100 px-2 py-1 rounded-full">
              sem NF vinculada
            </span>
          )}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando transações...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : transacoes.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma transação encontrada.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Descrição</th>
                <th className="pb-2 pr-4">Tipo</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {transacoes.map(t => (
                <tr key={t.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(t.data).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">{t.descricao}</td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${t.tipo === 'credito' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {t.tipo}
                    </span>
                  </td>
                  <td className={`py-2 text-right font-medium ${Number(t.valor) >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    R$ {Math.abs(Number(t.valor)).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
