import { useState } from 'react'
import { STATUSES } from '../constants/statuses'

const ACESSO_LABEL = { senha: 'Senha', certificado: 'Certificado', nao_tem: '—' }
const ACESSO_OPTS = [
  { value: 'senha', label: 'Senha' },
  { value: 'certificado', label: 'Certificado' },
  { value: 'nao_tem', label: 'Não tem' },
]

export function ClienteRow({ cliente, profilesMap = {}, profiles = [], onStatusChange, onAbrirPainel, onAtualizar, onExcluir }) {
  const [editando, setEditando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [form, setForm] = useState({
    nome: cliente.nome || '',
    cpf: cliente.cpf || '',
    acesso_gov_br: cliente.acesso_gov_br || 'nao_tem',
    status: cliente.status,
    responsavel_id: cliente.responsavel_id || '',
  })

  function set(campo, valor) {
    setForm(f => ({ ...f, [campo]: valor }))
  }

  async function salvar() {
    setSalvando(true)
    await onAtualizar(cliente.id, form)
    setSalvando(false)
    setEditando(false)
  }

  function cancelar() {
    setForm({
      nome: cliente.nome || '',
      cpf: cliente.cpf || '',
      acesso_gov_br: cliente.acesso_gov_br || 'nao_tem',
      status: cliente.status,
      responsavel_id: cliente.responsavel_id || '',
    })
    setEditando(false)
  }

  const inputCls = 'w-full border border-blue-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'
  const selectCls = 'w-full border border-blue-300 rounded px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500'

  if (editando) {
    return (
      <tr className="bg-blue-50 border-l-2 border-l-blue-400">
        <td className="px-2 py-2">
          <input value={form.cpf} onChange={e => set('cpf', e.target.value)} placeholder="CPF" className={inputCls} />
        </td>
        <td className="px-2 py-2">
          <input value={form.nome} onChange={e => set('nome', e.target.value)} placeholder="Nome" className={inputCls} />
        </td>
        <td className="px-2 py-2">
          <select value={form.acesso_gov_br} onChange={e => set('acesso_gov_br', e.target.value)} className={selectCls}>
            {ACESSO_OPTS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </td>
        <td className="px-2 py-2">
          <select value={form.status} onChange={e => set('status', e.target.value)} className={selectCls}>
            {STATUSES.map(s => <option key={s.key} value={s.key}>{s.label}</option>)}
          </select>
        </td>
        <td className="px-2 py-2">
          <select value={form.responsavel_id} onChange={e => set('responsavel_id', e.target.value)} className={selectCls}>
            <option value="">— nenhum —</option>
            {profiles.map(p => <option key={p.id} value={p.id}>{p.nome}</option>)}
          </select>
        </td>
        <td className="px-2 py-2 text-sm text-gray-400 max-w-[160px]">
          {cliente.observacoes
            ? <span title={cliente.observacoes} className="block truncate">{cliente.observacoes}</span>
            : <span className="text-gray-300">—</span>}
        </td>
        <td className="px-2 py-2">
          <div className="flex items-center gap-2">
            <button
              onClick={salvar}
              disabled={salvando}
              className="px-3 py-1 bg-blue-600 text-white text-xs font-medium rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {salvando ? '...' : 'Salvar'}
            </button>
            <button
              onClick={cancelar}
              className="px-3 py-1 bg-gray-100 text-gray-600 text-xs font-medium rounded hover:bg-gray-200"
            >
              Cancelar
            </button>
          </div>
        </td>
      </tr>
    )
  }

  return (
    <tr className="hover:bg-gray-50">
      <td className="px-4 py-3 text-sm text-gray-600 font-mono">{cliente.cpf || '—'}</td>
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
      <td className="px-4 py-3 text-sm text-gray-500">{profilesMap[cliente.responsavel_id] ?? '—'}</td>
      <td className="px-4 py-3 text-sm text-gray-500 max-w-[200px]">
        {cliente.observacoes
          ? <span title={cliente.observacoes} className="block truncate">{cliente.observacoes}</span>
          : <span className="text-gray-300">—</span>}
      </td>
      <td className="px-4 py-3">
        <div className="flex items-center gap-2">
          <button
            onClick={() => onAbrirPainel(cliente)}
            title="Ver detalhes"
            className="text-gray-400 hover:text-gray-700 text-xl leading-none font-bold"
          >
            ⋯
          </button>
          <button
            onClick={() => setEditando(true)}
            title="Editar"
            className="text-gray-400 hover:text-blue-600 text-sm px-1"
          >
            ✏
          </button>
          <button
            onClick={() => onExcluir(cliente.id, cliente.nome)}
            title="Excluir"
            className="text-gray-400 hover:text-red-600 text-sm px-1"
          >
            ✕
          </button>
        </div>
      </td>
    </tr>
  )
}
