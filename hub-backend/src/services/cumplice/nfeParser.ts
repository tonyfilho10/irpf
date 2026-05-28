import { XMLParser } from 'fast-xml-parser'

export interface NfeParsed {
  chaveAcesso: string
  cnpjEmitente: string
  cnpjDestinatario: string
  valorTotal: number
  dataEmissao: Date
  status: 'ativa' | 'cancelada' | 'denegada'
  tipo: 'entrada' | 'saida'
  itens: NfeItemParsed[]
}

export interface NfeItemParsed {
  descricao: string
  cfop: string
  ncm: string | null
  quantidade: number
  valorUnit: number
  valorTotal: number
}

interface DetRaw {
  prod?: {
    xProd?: unknown
    CFOP?: unknown
    NCM?: unknown
    qCom?: unknown
    vUnCom?: unknown
    vProd?: unknown
  }
}

const STATUS_MAP: Record<number, 'ativa' | 'cancelada' | 'denegada'> = {
  100: 'ativa',
  101: 'cancelada',
  110: 'denegada',
}

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: '@_',
  removeNSPrefix: true,   // suporte a XMLs com namespace (xmlns=...)
})

export function parseNfe(xml: string, cnpjCliente: string): NfeParsed {
  const doc = xmlParser.parse(xml)

  // Suporta nfeProc (NF autorizada) e NFe avulsa
  const infNFe =
    doc?.nfeProc?.NFe?.infNFe ??
    doc?.NFe?.infNFe

  if (!infNFe) {
    throw new Error('XML inválido: infNFe não encontrado')
  }

  const rawId: string = String(infNFe['@_Id'] ?? '')
  const chaveAcesso = rawId.replace(/^NFe/, '')

  if (chaveAcesso.length !== 44) {
    throw new Error(`Chave de acesso inválida: deve ter 44 dígitos (encontrado: ${chaveAcesso.length})`)
  }

  const cStat: number =
    doc?.nfeProc?.protNFe?.infProt?.cStat ??
    100

  const status = STATUS_MAP[cStat] ?? 'ativa'

  const cnpjEmitente = String(infNFe.emit?.CNPJ ?? '')
  const cnpjDestinatario = String(infNFe.dest?.CNPJ ?? '')

  const tipo: 'entrada' | 'saida' =
    cnpjEmitente === cnpjCliente ? 'saida' : 'entrada'

  const dhEmi: string = infNFe.ide?.dhEmi ?? infNFe.ide?.dEmi ?? ''
  const dataEmissao = new Date(dhEmi)

  if (isNaN(dataEmissao.getTime())) {
    throw new Error('XML inválido: data de emissão ausente ou inválida')
  }

  const valorTotal = Number(infNFe.total?.ICMSTot?.vNF ?? 0)

  // det pode ser objeto único ou array (quando há múltiplos itens)
  const detRaw = infNFe.det
  const detArray = (Array.isArray(detRaw) ? detRaw : [detRaw]) as DetRaw[]

  const itens: NfeItemParsed[] = detArray
    .filter(Boolean)
    .map((det) => ({
      descricao: String(det.prod?.xProd ?? ''),
      cfop: String(det.prod?.CFOP ?? ''),
      ncm: det.prod?.NCM ? String(det.prod.NCM) : null,
      quantidade: Number(det.prod?.qCom ?? 0),
      valorUnit: Number(det.prod?.vUnCom ?? 0),
      valorTotal: Number(det.prod?.vProd ?? 0),
    }))

  return {
    chaveAcesso,
    cnpjEmitente,
    cnpjDestinatario,
    valorTotal,
    dataEmissao,
    status,
    tipo,
    itens,
  }
}
