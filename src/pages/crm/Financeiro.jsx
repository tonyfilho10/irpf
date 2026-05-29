import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { STATUS_MAP, STATUSES } from '../../constants/statuses'
import { useAuth } from '../../hooks/useAuth'

const fmt = v => Number(v).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

function PagamentoRow({ cliente, onValor, onPago }) {
  const [editando, setEditando] = useState(false)
  const [valorLocal, setValorLocal] = useState('')

  function iniciarEdicao() {
    setValorLocal(cliente.valor_cobrado != null ? String(cliente.valor_cobrado).replace('.', ',') : '')
    setEditando(true)
  }

  function confirmarValor() {
    setEditando(false)
    const num = parseFloat(valorLocal.replace(',', '.'))
    onValor(cliente.id, isNaN(num) ? null : num)
  }

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3 text-sm font-medium text-gray-900">{cliente.nome}</td>
      <td className="px-4 py-3 text-sm text-gray-500 font-mono">{cliente.cpf || '—'}</td>
      <td className="px-4 py-3 text-sm">
        <span className={`inline-block px-2 py-0.5 rounded text-xs border ${STATUS_MAP[cliente.status]?.color ?? 'bg-gray-100 text-gray-600'}`}>
          {STATUS_MAP[cliente.status]?.label ?? cliente.status}
        </span>
      </td>
      <td className="px-4 py-3">
        {editando ? (
          <input
            autoFocus
            type="text"
            value={valorLocal}
            onChange={e => setValorLocal(e.target.value)}
            onBlur={confirmarValor}
            onKeyDown={e => { if (e.key === 'Enter') confirmarValor() }}
            placeholder="0,00"
            className="w-32 px-2 py-1 border border-blue-400 rounded text-sm text-right font-mono focus:outline-none"
          />
        ) : (
          <button
            onClick={iniciarEdicao}
            className="w-32 text-right text-sm font-mono px-2 py-1 rounded hover:bg-gray-100 border border-transparent hover:border-gray-200"
          >
            {cliente.valor_cobrado != null
              ? fmt(cliente.valor_cobrado)
              : <span className="text-gray-400 text-xs">clique para definir</span>
            }
          </button>
        )}
      </td>
      <td className="px-4 py-3 text-center">
        <input
          type="checkbox"
          checked={cliente.pago}
          onChange={e => onPago(cliente.id, e.target.checked)}
          className="w-4 h-4 text-blue-600 rounded cursor-pointer"
        />
      </td>
      <td className="px-4 py-3 text-sm">
        {cliente.pago ? (
          <span className="text-green-600 font-medium">Pago</span>
        ) : cliente.valor_cobrado != null ? (
          <span className="text-orange-500">Pendente</span>
        ) : (
          <span className="text-gray-400">—</span>
        )}
      </td>
    </tr>
  )
}

export default function Financeiro() {
  const [ano, setAno] = useState(2026)
  const [busca, setBusca] = useState('')
  const [filtroPago, setFiltroPago] = useState('todos')
  const [filtroStatus, setFiltroStatus] = useState('')
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const { logout } = useAuth()

  async function fetchClientes() {
    setLoading(true)
    const { data } = await supabase
      .from('clientes')
      .select('id, nome, cpf, status, valor_cobrado, pago')
      .eq('ano_referencia', ano)
      .order('nome')
    setClientes(data ?? [])
    setLoading(false)
  }

  useEffect(() => { fetchClientes() }, [ano])

  async function handleValor(clienteId, valor) {
    await supabase.from('clientes')
      .update({ valor_cobrado: valor, updated_at: new Date().toISOString() })
      .eq('id', clienteId)
    fetchClientes()
  }

  async function handlePago(clienteId, pago) {
    await supabase.from('clientes')
      .update({ pago, updated_at: new Date().toISOString() })
      .eq('id', clienteId)
    fetchClientes()
  }

  const totalCobrado = clientes.reduce((s, c) => s + (c.valor_cobrado ?? 0), 0)
  const totalPago = clientes.filter(c => c.pago).reduce((s, c) => s + (c.valor_cobrado ?? 0), 0)
  const totalPendente = totalCobrado - totalPago
  const semValor = clientes.filter(c => c.valor_cobrado == null).length

  const termo = busca.trim().toLowerCase()
  const clientesFiltrados = clientes.filter(c => {
    if (termo && !c.nome?.toLowerCase().includes(termo) && !c.cpf?.toLowerCase().includes(termo)) return false
    if (filtroPago === 'pago' && !c.pago) return false
    if (filtroPago === 'pendente' && c.pago) return false
    if (filtroStatus && c.status !== filtroStatus) return false
    return true
  })

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">← Dashboard</a>
          <h1 className="text-xl font-bold text-gray-900">Financeiro</h1>
          <select
            value={ano}
            onChange={e => setAno(Number(e.target.value))}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm"
          >
            {[2026, 2025, 2024].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>
        <button onClick={logout} className="text-sm text-red-500 hover:text-red-700">Sair</button>
      </header>

      <main className="p-6 max-w-7xl mx-auto">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Clientes</p>
            <p className="text-2xl font-bold text-gray-900">{clientes.length}</p>
            {semValor > 0 && <p className="text-xs text-orange-500 mt-1">{semValor} sem valor definido</p>}
          </div>
          <div className="bg-white rounded-lg border border-gray-200 p-4">
            <p className="text-xs text-gray-500 uppercase tracking-wide mb-1">Total Cobrado</p>
            <p className="text-2xl font-bold text-gray-900">{fmt(totalCobrado)}</p>
          </div>
          <div className="bg-white rounded-lg border border-green-200 bg-green-50 p-4">
            <p className="text-xs text-green-600 uppercase tracking-wide mb-1">Recebido</p>
            <p className="text-2xl font-bold text-green-700">{fmt(totalPago)}</p>
          </div>
          <div className="bg-white rounded-lg border border-orange-200 bg-orange-50 p-4">
            <p className="text-xs text-orange-600 uppercase tracking-wide mb-1">Pendente</p>
            <p className="text-2xl font-bold text-orange-600">{fmt(totalPendente)}</p>
          </div>
        </div>

        <div className="flex gap-3 mb-4 flex-wrap">
          <input
            type="text"
            placeholder="Buscar por nome ou CPF..."
            value={busca}
            onChange={e => setBusca(e.target.value)}
            className="flex-1 min-w-[200px] px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <select
            value={filtroStatus}
            onChange={e => setFiltroStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="">Todos os status</option>
            {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
          <select
            value={filtroPago}
            onChange={e => setFiltroPago(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          >
            <option value="todos">Pago: Todos</option>
            <option value="pago">Pagos</option>
            <option value="pendente">Pendentes</option>
          </select>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          {loading ? (
            <div className="p-8 text-center text-gray-400 text-sm">Carregando...</div>
          ) : clientesFiltrados.length === 0 ? (
            <div className="p-8 text-center text-gray-400 text-sm">Nenhum cliente encontrado.</div>
          ) : (
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  {['Nome', 'CPF', 'Status', 'Valor Cobrado', 'Pago', 'Situação'].map(h => (
                    <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {clientesFiltrados.map(c => (
                  <PagamentoRow
                    key={c.id}
                    cliente={c}
                    onValor={handleValor}
                    onPago={handlePago}
                  />
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  )
}
