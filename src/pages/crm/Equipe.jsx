import { useState, useEffect } from 'react'
import { supabase } from '../../lib/supabase'
import { useAuth } from '../../hooks/useAuth'
import { Navigate } from 'react-router-dom'

export default function Equipe() {
  const { isAdmin, loading } = useAuth()
  const [responsaveis, setResponsaveis] = useState([])
  const [novoNome, setNovoNome] = useState('')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState('')

  useEffect(() => { fetchResponsaveis() }, [])

  async function fetchResponsaveis() {
    const { data } = await supabase
      .from('responsaveis')
      .select('*')
      .order('nome')
    setResponsaveis(data ?? [])
  }

  async function adicionarResponsavel(e) {
    e.preventDefault()
    const nome = novoNome.trim()
    if (!nome) return
    setSalvando(true)
    setErro('')
    const { error } = await supabase.from('responsaveis').insert({ nome })
    if (error) {
      setErro('Erro ao adicionar. Tente novamente.')
    } else {
      setNovoNome('')
      await fetchResponsaveis()
    }
    setSalvando(false)
  }

  async function toggleAtivo(r) {
    await supabase.from('responsaveis').update({ ativo: !r.ativo }).eq('id', r.id)
    fetchResponsaveis()
  }

  async function excluirResponsavel(r) {
    if (!window.confirm(`Excluir "${r.nome}"? Clientes vinculados ficarão sem responsável.`)) return
    await supabase.from('responsaveis').delete().eq('id', r.id)
    fetchResponsaveis()
  }

  if (loading) return null
  if (!isAdmin) return <Navigate to="/" replace />

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">← Voltar</a>
          <h1 className="text-xl font-bold text-gray-900">Responsáveis</h1>
        </div>

        <form onSubmit={adicionarResponsavel} className="bg-white rounded-lg border border-gray-200 p-4 mb-6">
          <h2 className="text-sm font-medium text-gray-700 mb-3">Adicionar responsável</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={novoNome}
              onChange={e => setNovoNome(e.target.value)}
              placeholder="Nome completo"
              className="flex-1 border border-gray-300 rounded px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
            <button
              type="submit"
              disabled={salvando || !novoNome.trim()}
              className="px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded hover:bg-blue-700 disabled:opacity-50"
            >
              {salvando ? 'Salvando...' : 'Adicionar'}
            </button>
          </div>
          {erro && <p className="mt-2 text-sm text-red-600">{erro}</p>}
        </form>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Nome', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {responsaveis.length === 0 && (
                <tr>
                  <td colSpan={3} className="px-4 py-6 text-center text-sm text-gray-400">
                    Nenhum responsável cadastrado.
                  </td>
                </tr>
              )}
              {responsaveis.map(r => (
                <tr key={r.id}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{r.nome}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      r.ativo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {r.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => toggleAtivo(r)}
                        className="text-xs text-gray-500 hover:text-gray-800 underline"
                      >
                        {r.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                      <button
                        onClick={() => excluirResponsavel(r)}
                        className="text-xs text-red-400 hover:text-red-700 underline"
                      >
                        Excluir
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
