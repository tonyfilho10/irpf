import Papa from 'papaparse'
import fs from 'fs'

const csvContent = fs.readFileSync('/Users/tonyfilho/Downloads/Planilha IRPF - 2026.csv', 'utf-8')
const lines = csvContent.split('\n')
const csvFromRow9 = lines.slice(8).join('\n')

const { data: rows } = Papa.parse(csvFromRow9, {
  header: true,
  skipEmptyLines: true,
})

const PLACEHOLDERS = [
  'NA PASTA INFORME - FOLHA', 'SEM INFORME - FOLHA', 'AUTONOMO', 'MEI',
  'S', '-', '', 'NA PASTA INFORME', 'SEM INFORME', 'CNPJ DELA',
]

const SKIP_KEYWORDS = [
  'não tem interesse', 'nao tem interesse', 'n tem interesse',
  'não cobrar', 'nao cobrar', 'não vai fazer', 'nao vai fazer',
  'não quis fazer', 'n vai fazer', 'nao quis',
  'encerramento', 'ele mesmo irá fazer',
]

function cleanName(eli, nome) {
  const nomeClean = (nome || '').trim()
  const nomeUpper = nomeClean.toUpperCase()
  if (nomeClean.length > 4 && !PLACEHOLDERS.includes(nomeUpper) && !nomeUpper.startsWith('SEM ') && !nomeUpper.startsWith('NA PASTA')) {
    return nomeClean
  }
  if (eli && eli.trim().length > 3) {
    let name = eli
      .replace(/\(.*$/s, '')
      .replace(/[-–]\s*(erlon|fabricio|tony|luan|prazo|aguardando|falar|falei|contato|feita|pg\b|pag|marcelo|fabricio|verificar|douglas|ruan|nadja|kaop|rebeca).*$/i, '')
      .replace(/\s*\d{2}\s+\d{4,5}[-\s]\d{4}.*$/, '')
      .replace(/\b(PG|FAM|JÁ TEM CONTATO|JA TEM CONTATO)\b.*/gi, '')
      .replace(/\s+/g, ' ')
      .trim()
    if (name.length > 3) return name
  }
  return null
}

function normalizeAcesso(val) {
  if (!val || !val.trim()) return ''
  const v = val.toUpperCase().trim()
  if (v === 'CERTIFICADO' || v.startsWith('CERT')) return 'CERTIFICADO'
  if (v === 'MANUAL') return 'SENHA'
  if (v.length > 3) return 'SENHA'
  return ''
}

const seenCpfs = new Set()
const clientes = []

for (const row of rows) {
  const eli = (row['ELI'] || '').trim()
  const nome = (row['NOME'] || '').trim()
  const cpf = (row['CPF'] || '').trim()
  const acessoRaw = (row['ACESSO GOV.BR'] || '').trim()

  const eliLower = eli.toLowerCase()
  if (SKIP_KEYWORDS.some(k => eliLower.includes(k))) continue

  const clienteNome = cleanName(eli, nome)
  if (!clienteNome || clienteNome.length < 3) continue

  // Pular CPF duplicado
  if (cpf && seenCpfs.has(cpf)) continue
  if (cpf) seenCpfs.add(cpf)

  clientes.push({
    NOME: clienteNome,
    CPF: cpf,
    'ACESSO GOV.BR': normalizeAcesso(acessoRaw),
  })
}

const csv = Papa.unparse(clientes)
fs.writeFileSync('/Users/tonyfilho/Downloads/clientes-limpo.csv', csv, 'utf-8')

console.log(`✅ Gerado: ${clientes.length} clientes`)
console.log('📁 Arquivo: /Users/tonyfilho/Downloads/clientes-limpo.csv')
console.log('\nPrimeiros 5:')
clientes.slice(0, 5).forEach(c => console.log(`  - ${c.NOME} | ${c.CPF || '(sem CPF)'} | ${c['ACESSO GOV.BR'] || 'nao_tem'}`))
