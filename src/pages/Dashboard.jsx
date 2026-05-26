import { useState } from 'react'
import { STATUSES } from '../constants/statuses'
import { useClientes } from '../hooks/useClientes'
import { useAuth } from '../hooks/useAuth'
import { CardResumo } from '../components/CardResumo'
import { FiltroBar } from '../components/FiltroBar'
import { ClienteRow } from '../components/ClienteRow'
import { PainelLateral } from '../components/PainelLateral'
import { ModalNovoCliente } from '../components/ModalNovoCliente'
import { useProfiles } from '../hooks/useProfiles'

export default function Dashboard() {
  const [ano, setAno] = useState(2026)
  const [busca, setBusca] = useState('')
  const [statusFiltro, setStatusFiltro] = useState('')
  const [responsavelFiltro, setResponsavelFiltro] = useState('')
  const [clienteSelecionado, setClienteSelecionado] = useState(null)
  const [modalAberto, setModalAberto] = useState(false)
  const { logout, isAdmin } = useAuth()
  const profiles = useProfiles()

  const { clientes, contagens, loading, updateStatus, fetchHistorico, updateObservacoes, addCliente, updateCliente, deleteCliente } = useClientes({
    ano,
    status: statusFiltro || null,
    responsavelId: responsavelFiltro || null,
    busca,
  })

  const profilesMap = Object.fromEntries(profiles.map(p => [p.id, p.nome]))

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <h1 className="text-xl font-bold text-gray-900">Controle IR</h1>
          <select
            value={ano}
            onChange={e => setAno(Number(e.target.value))}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm"
          >
            {[2026, 2025, 2024].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <nav className="flex items-center gap-4">
          <button
            onClick={() => setModalAberto(true)}
            className="px-3 py-1.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700"
          >
            + Novo Cliente
          </button>
          <a href="/financeiro" className="text-sm text-gray-600 hover:text-gray-900">Financeiro</a>
          <a href="/importacao" className="text-sm text-gray-600 hover:text-gray-900">Importar CSV</a>
          {isAdmin && <a href="/equipe" className="text-sm text-gray-600 hover:text-gray-900">Equipe</a>}
          <button onClick={logout} className="text-sm text-red-500 hover:text-red-700">Sair</button>
        </nav>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-3 mb-6">
          <button
            onClick={() => setStatusFiltro('')}
            className={`flex flex-col items-center p-3 rounded-lg border-2 transition-all w-full
              ${!statusFiltro ? 'border-blue-500 shadow-md bg-blue-50' : 'border-gray-200 hover:border-gray-300 bg-white'}`}
          >
            <span className="text-2xl font-bold text-gray-900">
              {Object.values(contagens).reduce((s, v) => s + v, 0)}
            </span>
            <span className="text-xs text-center mt-1 font-medium leading-tight text-gray-600">Total</span>
          </button>
          {STATUSES.map(s => (
            <CardResumo
              key={s.key}
              statusKey={s.key}
              count={contagens[s.key] ?? 0}
              onClick={() => setStatusFiltro(f => f === s.key ? '' : s.key)}
              ativo={statusFiltro === s.key}
            />
          ))}
        </div>

        <FiltroBar
          busca={busca}
          onBusca={setBusca}
          statusFiltro={statusFiltro}
          onStatusFiltro={setStatusFiltro}
          responsaveis={profiles}
          responsavelFiltro={responsavelFiltro}
          onResponsavelFiltro={setResponsavelFiltro}
        />

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-400 text-sm">Carregando...</div>
          ) : clientes.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Nenhum cliente encontrado.</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['CPF', 'Nome', 'Acesso GOV.BR', 'Status', 'Responsável', 'Observações', ''].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {clientes.map(c => (
                  <ClienteRow
                    key={c.id}
                    cliente={c}
                    profilesMap={profilesMap}
                    profiles={profiles}
                    onStatusChange={updateStatus}
                    onAbrirPainel={setClienteSelecionado}
                    onAtualizar={updateCliente}
                    onExcluir={async (id, nome) => {
                      if (!window.confirm(`Excluir "${nome}"?`)) return
                      await deleteCliente(id)
                    }}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>

      {clienteSelecionado && (
        <PainelLateral
          cliente={clienteSelecionado}
          onFechar={() => setClienteSelecionado(null)}
          onUpdateObservacoes={updateObservacoes}
          fetchHistorico={fetchHistorico}
        />
      )}

      {modalAberto && (
        <ModalNovoCliente
          profiles={profiles}
          onSalvar={addCliente}
          onFechar={() => setModalAberto(false)}
        />
      )}


    </div>
  )
}
