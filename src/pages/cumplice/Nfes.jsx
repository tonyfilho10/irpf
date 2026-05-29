import { useState } from 'react'
import { useNfes } from '../../hooks/cumplice/useNfes'
import { useCliente } from '../../context/ClienteContext'
import { hubApi } from '../../lib/hubApi'

export default function Nfes() {
  const { clienteAtivo } = useCliente()
  const { nfes, loading, error, refetch } = useNfes()
  const [uploading, setUploading] = useState(false)
  const [uploadMsg, setUploadMsg] = useState(null) // { tipo: 'ok'|'erro', texto: string }

  async function handleUpload(e) {
    const file = e.target.files[0]
    if (!file || !clienteAtivo) return
    setUploading(true)
    setUploadMsg(null)
    const form = new FormData()
    form.append('arquivo', file)
    form.append('clienteId', clienteAtivo.id)
    try {
      await hubApi.postForm('/cumplice/nfe', form)
      setUploadMsg({ tipo: 'ok', texto: 'NF-e importada com sucesso!' })
      refetch()
    } catch (err) {
      setUploadMsg({ tipo: 'erro', texto: err.message })
    } finally {
      setUploading(false)
      e.target.value = ''
    }
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-xl font-semibold text-gray-800">NF-es</h1>
        <label className={`cursor-pointer text-sm px-4 py-2 rounded-lg transition-colors ${uploading ? 'bg-gray-200 text-gray-400 cursor-not-allowed' : 'bg-indigo-600 text-white hover:bg-indigo-700'}`}>
          {uploading ? 'Importando...' : '+ Importar XML'}
          <input
            type="file"
            accept=".xml"
            className="hidden"
            onChange={handleUpload}
            disabled={uploading}
          />
        </label>
      </div>

      {uploadMsg && (
        <div className={`mb-4 px-4 py-2 rounded-lg text-sm ${uploadMsg.tipo === 'ok' ? 'bg-green-50 text-green-700 border border-green-100' : 'bg-red-50 text-red-700 border border-red-100'}`}>
          {uploadMsg.texto}
        </div>
      )}

      {loading ? (
        <p className="text-sm text-gray-400">Carregando NF-es...</p>
      ) : error ? (
        <p className="text-sm text-red-500">{error}</p>
      ) : nfes.length === 0 ? (
        <p className="text-sm text-gray-400 italic">Nenhuma NF-e importada ainda. Use o botão acima para importar um XML.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs text-gray-400 uppercase tracking-wider">
                <th className="pb-2 pr-4">Chave</th>
                <th className="pb-2 pr-4">Data</th>
                <th className="pb-2 pr-4">Tipo</th>
                <th className="pb-2 pr-4">Status</th>
                <th className="pb-2 pr-4">Itens</th>
                <th className="pb-2 text-right">Valor</th>
              </tr>
            </thead>
            <tbody>
              {nfes.map(nfe => (
                <tr key={nfe.id} className="border-b border-gray-50 hover:bg-gray-50">
                  <td className="py-2 pr-4 font-mono text-xs text-gray-500 truncate max-w-[120px]">
                    {nfe.chaveAcesso.slice(0, 16)}…
                  </td>
                  <td className="py-2 pr-4 whitespace-nowrap">
                    {new Date(nfe.dataEmissao).toLocaleDateString('pt-BR')}
                  </td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${nfe.tipo === 'saida' ? 'bg-green-100 text-green-700' : 'bg-blue-100 text-blue-700'}`}>
                      {nfe.tipo === 'saida' ? 'Saída' : 'Entrada'}
                    </span>
                  </td>
                  <td className="py-2 pr-4">
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${nfe.status === 'ativa' ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {nfe.status}
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-gray-500">{nfe.itens?.length ?? 0}</td>
                  <td className="py-2 text-right font-medium">
                    R$ {Number(nfe.valorTotal).toLocaleString('pt-BR', { minimumFractionDigits: 2 })}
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
