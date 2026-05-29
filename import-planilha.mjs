import { createClient } from '@supabase/supabase-js'
import Papa from 'papaparse'
import fs from 'fs'

const supabase = createClient(
  'https://mswudmmwrbvnpjwfqwjh.supabase.co',
  'sb_publishable_5MVFenKb_gLNcLOxoYSrQw_HXCRMNCU'
)

// Login para ter permissão de inserir (RLS exige usuário autenticado)
const EMAIL = process.argv[2]
const SENHA = process.argv[3]

if (!EMAIL || !SENHA) {
  console.error('Uso: node import-planilha.mjs <email> <senha>')
  process.exit(1)
}

const { error: loginError } = await supabase.auth.signInWithPassword({ email: EMAIL, password: SENHA })
if (loginError) {
  console.error('Erro no login:', loginError.message)
  process.exit(1)
}
console.log('✓ Login OK')

// Ler CSV pulando as 8 primeiras linhas de legenda
const csvContent = fs.readFileSync('/Users/tonyfilho/Downloads/Planilha IRPF - 2026.csv', 'utf-8')
const lines = csvContent.split('\n')
const csvFromRow9 = lines.slice(8).join('\n')

const { data: rows } = Papa.parse(csvFromRow9, {
  header: true,
  skipEmptyLines: true,
})

const PLACEHOLDERS = [
  'NA PASTA INFORME - FOLHA', 'SEM INFORME - FOLHA',
  'AUTONOMO', 'MEI', 'S', '-', '', 'NA PASTA INFORME',
]

const SKIP_KEYWORDS = [
  'não tem interesse', 'nao tem interesse', 'n tem interesse',
  'não cobrar', 'nao cobrar', 'encerramento',
  'ele mesmo irá fazer', 'n vai fazer',
]

function cleanName(eli, nome) {
  const nomeClean = (nome || '').trim()
  if (nomeClean && !PLACEHOLDERS.includes(nomeClean.toUpperCase()) && nomeClean.length > 3) {
    return nomeClean
  }
  if (eli && eli.trim().length > 3) {
    let name = eli
      .replace(/\(.*$/, '')
      .replace(/[-–]\s*(erlon|fabricio|tony|luan|prazo|aguardando|falar|falei|contato|feita|pg).*$/i, '')
      .replace(/\s*-?\s*\d{2}\s+\d{4,5}[-\s]\d{4}.*$/, '')
      .replace(/\bPG\b/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (name.length > 3) return name
  }
  return null
}

function normalizeAcesso(val) {
  if (!val || !val.trim()) return 'nao_tem'
  const v = val.toUpperCase().trim()
  if (v.includes('CERT')) return 'certificado'
  if (v === 'MANUAL') return 'senha'
  if (v.length > 3) return 'senha'
  return 'nao_tem'
}

function normalizeStatus(val) {
  if (!val || !val.trim()) return 'aguardando_documentacao'
  const v = val.toLowerCase().trim()
  if (v.includes('transmit')) return 'transmitida'
  if (v === 'ok') return 'enviada_ao_cliente'
  if (v.includes('sem doc')) return 'documentacao_incompleta'
  if (v.includes('não fazer') || v.includes('nao fazer') || v.includes('ele mesmo')) return 'aguardando_documentacao'
  return 'aguardando_documentacao'
}

const clientes = []
const ignorados = []

for (const row of rows) {
  const eli = row['ELI'] || ''
  const nome = row['NOME'] || ''
  const cpf = (row['CPF'] || '').trim()
  const acessoRaw = row['ACESSO GOV.BR'] || ''
  const statusRaw = row['STATUS'] || ''

  const eliLower = eli.toLowerCase()
  if (SKIP_KEYWORDS.some(k => eliLower.includes(k))) {
    ignorados.push(eli.substring(0, 40))
    continue
  }

  const clienteNome = cleanName(eli, nome)
  if (!clienteNome || clienteNome.length < 3) continue

  clientes.push({
    nome: clienteNome,
    cpf: cpf,
    acesso_gov_br: normalizeAcesso(acessoRaw),
    ano_referencia: 2026,
    status: normalizeStatus(statusRaw),
  })
}

console.log(`\n📋 Clientes para importar: ${clientes.length}`)
console.log(`⏭  Ignorados: ${ignorados.length}`)
console.log('\nPreview dos primeiros 5:')
clientes.slice(0, 5).forEach(c => {
  console.log(`  - ${c.nome} | CPF: ${c.cpf || '(vazio)'} | ${c.acesso_gov_br} | ${c.status}`)
})

// Inserir em lotes de 50
let ok = 0
let erros = 0

for (let i = 0; i < clientes.length; i += 50) {
  const batch = clientes.slice(i, i + 50)
  const { error } = await supabase.from('clientes').insert(batch)
  if (error) {
    console.error(`Erro no lote ${i}–${i + batch.length}:`, error.message)
    erros += batch.length
  } else {
    ok += batch.length
    process.stdout.write(`\r⬆  Inserindo... ${ok}/${clientes.length}`)
  }
}

console.log(`\n\n✅ Importação concluída: ${ok} inseridos, ${erros} erros`)
