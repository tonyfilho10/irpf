import KpiCard from '../../components/KpiCard'
import { useDre } from '../../hooks/cumplice/useDre'
import { useCompras } from '../../hooks/cumplice/useCompras'
import { useDespesas } from '../../hooks/cumplice/useDespesas'
import { useBanco } from '../../hooks/cumplice/useBanco'

function formatBRL(valor) {
  return `R$ ${Number(valor ?? 0).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}`
}

export default function CumpliceDashboard() {
  const agora = new Date()
  const mes = agora.getMonth() + 1
  const ano = agora.getFullYear()

  const { dre, loading: loadingDre } = useDre({ mes, ano })
  const { compras } = useCompras({ temNota: 'false' })
  const { despesas } = useDespesas({ temComprovante: 'false' })
  const { transacoes } = useBanco({ tipo: 'credito', nfeId: 'null' })

  const nomesMes = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

  return (
    <div className="p-6">
      <div className="flex items-baseline gap-2 mb-6">
        <h1 className="text-xl font-semibold text-gray-800">Cúmplice</h1>
        <span className="text-sm text-gray-400">{nomesMes[mes - 1]} / {ano}</span>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-8">
        <KpiCard
          titulo="Compras sem nota"
          valor={compras.length}
          descricao={compras.length === 1 ? '1 compra sem NF' : `${compras.length} compras sem NF`}
          href="/cumplice/compras?temNota=false"
          cor="amber"
        />
        <KpiCard
          titulo="Receita não declarada"
          valor={transacoes.length}
          descricao="créditos bancários sem NF vinculada"
          href="/cumplice/banco?tipo=credito&nfeId=null"
          cor="red"
        />
        <KpiCard
          titulo="Despesas sem comprovante"
          valor={despesas.length}
          descricao={despesas.length === 1 ? '1 despesa sem comprovante' : `${despesas.length} despesas sem comprovante`}
          href="/cumplice/despesas?temComprovante=false"
          cor="amber"
        />
        <KpiCard
          titulo="Lucro do mês"
          valor={loadingDre ? '...' : formatBRL(dre?.lucroBruto)}
          descricao={dre ? `Margem: ${dre.margem}%` : ''}
          href={`/cumplice/dre?mes=${mes}&ano=${ano}`}
          cor={!dre || dre.lucroBruto >= 0 ? 'green' : 'red'}
          loading={loadingDre}
        />
      </div>

      {dre && !loadingDre && (
        <div className="bg-white border border-gray-100 rounded-xl p-4 max-w-sm">
          <p className="text-xs font-medium text-gray-400 uppercase tracking-wider mb-3">
            Resumo {nomesMes[mes - 1]}/{ano}
          </p>
          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-500">Receita</span>
              <span className="text-green-600 font-medium">{formatBRL(dre.receitaTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Compras</span>
              <span className="text-gray-700">– {formatBRL(dre.totalCompras)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-gray-500">Despesas</span>
              <span className="text-gray-700">– {formatBRL(dre.totalDespesas)}</span>
            </div>
            <div className="flex justify-between pt-2 border-t border-gray-100 font-semibold">
              <span className="text-gray-700">Lucro</span>
              <span className={dre.lucroBruto >= 0 ? 'text-green-600' : 'text-red-600'}>
                {formatBRL(dre.lucroBruto)}
              </span>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
