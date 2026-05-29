import { useSearchParams } from 'react-router-dom'
import { useDre } from '../../hooks/cumplice/useDre'

const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
               'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro']

function fmt(v) {
  return `R$ ${Number(v ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
}

export default function Dre() {
  const [params] = useSearchParams()
  const agora = new Date()
  const mesParam = params.get('mes')
  const mes = (!mesParam || mesParam === 'atual') ? agora.getMonth() + 1 : Number(mesParam)
  const ano = Number(params.get('ano')) || agora.getFullYear()

  const { dre, loading, error } = useDre({ mes, ano })

  return (
    <div className="p-6">
      <div className="flex items-baseline gap-2 mb-6">
        <h1 className="text-xl font-semibold text-gray-800">DRE Simplificado</h1>
        <span className="text-sm text-gray-400">{MESES[mes - 1]} / {ano}</span>
      </div>

      {loading ? (
        <p className="text-sm text-gray-400">Calculando...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : !dre ? null : (
        <div className="max-w-md">
          <div className="bg-white border border-gray-100 rounded-xl overflow-hidden">
            <div className="space-y-0">
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-50">
                <span className="text-sm text-gray-600">Receita total</span>
                <span className="text-sm font-semibold text-green-600">{fmt(dre.receitaTotal)}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-50">
                <span className="text-sm text-gray-500">(–) Compras</span>
                <span className="text-sm text-gray-700">{fmt(dre.totalCompras)}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-3 border-b border-gray-100">
                <span className="text-sm text-gray-500">(–) Despesas</span>
                <span className="text-sm text-gray-700">{fmt(dre.totalDespesas)}</span>
              </div>
              <div className="flex justify-between items-center px-4 py-4 bg-gray-50">
                <span className="text-base font-semibold text-gray-800">Lucro bruto</span>
                <span className={`text-base font-bold ${dre.lucroBruto >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {fmt(dre.lucroBruto)}
                </span>
              </div>
            </div>
          </div>
          <p className="mt-3 text-xs text-gray-400 text-right">
            Margem: <span className="font-medium text-gray-600">{dre.margem}%</span>
          </p>
        </div>
      )}
    </div>
  )
}
