import { useState, useRef } from 'react'
import Papa from 'papaparse'
import { supabase } from '../../lib/supabase'

function normalizeAcesso(val) {
  if (!val) return 'nao_tem'
  const v = val.toUpperCase().trim()
  if (v.includes('CERT')) return 'certificado'
  if (v.includes('SENHA') || v.includes('GOV')) return 'senha'
  return 'nao_tem'
}

export default function Importacao() {
  const [ano, setAno] = useState(2026)
  const [rows, setRows] = useState([])
  const [headers, setHeaders] = useState([])
  const [mapa, setMapa] = useState({ nome: '', cpf: '', acesso: '' })
  const [importando, setImportando] = useState(false)
  const [resultado, setResultado] = useState(null)
  const fileRef = useRef()

  function handleFile(e) {
    const file = e.target.files[0]
    if (!file) return
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: ({ data, meta }) => {
        const fields = meta.fields ?? []
        setHeaders(fields)
        setRows(data)
        setMapa({
          nome: fields.find(f => /cliente|nome/i.test(f)) ?? '',
          cpf: fields.find(f => /cpf/i.test(f)) ?? '',
          acesso: fields.find(f => /acesso|gov/i.test(f)) ?? '',
        })
      },
    })
  }

  async function handleImportar() {
    if (!mapa.nome || !mapa.cpf) return
    setImportando(true)

    const registros = rows
      .filter(r => r[mapa.nome]?.trim())
      .map(r => ({
        nome: r[mapa.nome].trim(),
        cpf: r[mapa.cpf]?.trim() ?? '',
        acesso_gov_br: normalizeAcesso(mapa.acesso ? r[mapa.acesso] : ''),
        ano_referencia: ano,
        status: 'aguardando_documentacao',
      }))

    // Busca CPFs já cadastrados para este ano e evita duplicatas
    const cpfsNoCSV = registros.map(r => r.cpf).filter(Boolean)
    const { data: existentes } = await supabase
      .from('clientes')
      .select('cpf')
      .eq('ano_referencia', ano)
      .in('cpf', cpfsNoCSV.length > 0 ? cpfsNoCSV : [''])

    const cpfsExistentes = new Set(existentes?.map(e => e.cpf) ?? [])
    const novos = registros.filter(r => !r.cpf || !cpfsExistentes.has(r.cpf))
    const ignorados = registros.length - novos.length

    let ok = 0
    let erros = 0
    let erroMsg = null

    for (let i = 0; i < novos.length; i += 50) {
      const { error } = await supabase.from('clientes').insert(novos.slice(i, i + 50))
      if (error) {
        erros += Math.min(50, novos.length - i)
        if (!erroMsg) erroMsg = error.message
      } else {
        ok += Math.min(50, novos.length - i)
      }
    }

    setResultado({ ok, erros, ignorados, erroMsg })
    setImportando(false)
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-3xl mx-auto">
        <div className="flex items-center gap-4 mb-6">
          <a href="/" className="text-sm text-gray-500 hover:text-gray-700">← Voltar</a>
          <h1 className="text-xl font-bold text-gray-900">Importar CSV</h1>
          <select
            value={ano}
            onChange={e => { setAno(Number(e.target.value)); setResultado(null) }}
            className="px-3 py-1.5 border border-gray-300 rounded text-sm"
          >
            {[2026, 2025, 2024].map(y => <option key={y} value={y}>{y}</option>)}
          </select>
        </div>

        <div className="bg-white rounded-lg border border-gray-200 p-6 space-y-6">
          <div>
            <p className="text-sm text-gray-600 mb-4">
              Exporte a planilha Google Sheets como CSV (Arquivo → Fazer download → CSV) e selecione abaixo.
              Todos os clientes serão importados com status <strong>Aguardando Documentação</strong>.
            </p>
            <label className="block text-sm font-medium text-gray-700 mb-2">Arquivo CSV</label>
            <input
              ref={fileRef}
              type="file"
              accept=".csv"
              onChange={handleFile}
              className="text-sm text-gray-600 file:mr-3 file:py-1.5 file:px-4 file:rounded file:border-0 file:bg-blue-50 file:text-blue-700 file:text-sm file:font-medium hover:file:bg-blue-100"
            />
          </div>

          {headers.length > 0 && (
            <>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-3">Mapeamento de colunas</p>
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { campo: 'nome', label: 'Nome do Cliente *' },
                    { campo: 'cpf', label: 'CPF *' },
                    { campo: 'acesso', label: 'Acesso GOV.BR' },
                  ].map(({ campo, label }) => (
                    <div key={campo}>
                      <label className="block text-xs text-gray-500 mb-1">{label}</label>
                      <select
                        value={mapa[campo]}
                        onChange={e => setMapa(m => ({ ...m, [campo]: e.target.value }))}
                        className="w-full px-2 py-1.5 border border-gray-300 rounded text-sm"
                      >
                        <option value="">— selecionar —</option>
                        {headers.map(h => <option key={h} value={h}>{h}</option>)}
                      </select>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-sm font-medium text-gray-700 mb-2">
                  Preview — primeiros 5 de {rows.length} registros
                </p>
                <div className="overflow-x-auto border border-gray-200 rounded">
                  <table className="text-xs w-full">
                    <thead className="bg-gray-50">
                      <tr>
                        {['Nome', 'CPF', 'Acesso'].map(h => (
                          <th key={h} className="px-3 py-2 text-left text-gray-500 font-medium">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {rows.slice(0, 5).map((r, i) => (
                        <tr key={i}>
                          <td className="px-3 py-2">{r[mapa.nome] ?? '—'}</td>
                          <td className="px-3 py-2 font-mono">{r[mapa.cpf] ?? '—'}</td>
                          <td className="px-3 py-2">{mapa.acesso ? r[mapa.acesso] : '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {resultado ? (
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <p className="text-green-800 font-medium">Importação concluída</p>
                  <p className="text-sm text-green-700 mt-1">
                    {resultado.ok} novos clientes importados
                    {resultado.ignorados > 0 && ` · ${resultado.ignorados} já existiam (ignorados)`}
                    {resultado.erros > 0 && ` · ${resultado.erros} erros`}
                  </p>
                  {resultado.erroMsg && (
                    <p className="text-xs text-red-700 mt-2 font-mono bg-red-50 p-2 rounded">
                      Erro: {resultado.erroMsg}
                    </p>
                  )}
                  <a href="/" className="mt-3 inline-block text-sm text-blue-600 hover:underline">
                    Ver dashboard →
                  </a>
                </div>
              ) : (
                <button
                  onClick={handleImportar}
                  disabled={importando || !mapa.nome || !mapa.cpf}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {importando ? 'Importando...' : `Importar ${rows.length} registros`}
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
