import { useState, useEffect } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../hooks/useAuth'
import { Navigate } from 'react-router-dom'

export default function Equipe() {
  const { isAdmin, loading } = useAuth()
  const [membros, setMembros] = useState([])

  useEffect(() => { fetchMembros() }, [])

  async function fetchMembros() {
    const { data } = await supabase.from('profiles').select('*').order('nome')
    setMembros(data ?? [])
  }

  async function toggleAtivo(membro) {
    await supabase.from('profiles').update({ ativo: !membro.ativo }).eq('id', membro.id)
    fetchMembros()
  }

  if (loading) return null
  if (!isAdmin) return <Navigate to="/" replace />

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">← Voltar</a>
          <h1 className="text-xl font-bold text-gray-900">Equipe</h1>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            <strong>Para adicionar um novo membro:</strong> acesse o dashboard do Supabase →
            Authentication → Users → Add user. Preencha o e-mail, senha e em <em>User metadata</em> adicione:
          </p>
          <pre className="mt-2 text-xs bg-blue-100 rounded p-2 font-mono">
            {`{ "nome": "Nome do Membro", "role": "membro" }`}
          </pre>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                {['Nome', 'Papel', 'Status', ''].map(h => (
                  <th key={h} className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wide">
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {membros.map(m => (
                <tr key={m.id}>
                  <td className="px-4 py-3 text-sm font-medium text-gray-900">{m.nome}</td>
                  <td className="px-4 py-3 text-sm text-gray-500 capitalize">{m.role}</td>
                  <td className="px-4 py-3">
                    <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                      m.ativo ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                    }`}>
                      {m.ativo ? 'Ativo' : 'Inativo'}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    {m.role !== 'admin' && (
                      <button
                        onClick={() => toggleAtivo(m)}
                        className="text-xs text-gray-500 hover:text-gray-800 underline"
                      >
                        {m.ativo ? 'Desativar' : 'Ativar'}
                      </button>
                    )}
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
