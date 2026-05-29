import { Response } from 'express'
import { Prisma } from '@prisma/client'
import { AuthRequest } from '../../middlewares/auth'
import { parseNfe } from '../../services/cumplice/nfeParser'
import { prisma } from '../../prisma'

export async function uploadNfe(req: AuthRequest, res: Response): Promise<void> {
  if (!req.file) {
    res.status(400).json({ error: 'Arquivo XML é obrigatório' })
    return
  }

  const clienteId = req.clientePrime!.id
  const cnpjCliente = req.clientePrime!.cnpj
  const xmlString = req.file.buffer.toString('utf-8')

  let parsed
  try {
    parsed = parseNfe(xmlString, cnpjCliente)
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : 'Erro ao processar XML'
    res.status(422).json({ error: message })
    return
  }

  // Verifica duplicata
  const existing = await prisma.nfe.findUnique({
    where: { chaveAcesso: parsed.chaveAcesso },
  })
  if (existing) {
    res.status(409).json({ error: 'nfe_duplicada', chaveAcesso: parsed.chaveAcesso })
    return
  }

  let nfe
  try {
    nfe = await prisma.$transaction(async (tx) => {
      const created = await tx.nfe.create({
        data: {
          clienteId,
          chaveAcesso: parsed.chaveAcesso,
          cnpjEmitente: parsed.cnpjEmitente,
          cnpjDestinatario: parsed.cnpjDestinatario,
          valorTotal: parsed.valorTotal,
          dataEmissao: parsed.dataEmissao,
          cfop: parsed.itens[0]?.cfop ?? '',
          tipo: parsed.tipo,
          status: parsed.status,
          xmlRaw: xmlString,
          itens: {
            create: parsed.itens.map((item) => ({
              descricao: item.descricao,
              cfop: item.cfop,
              ncm: item.ncm ?? null,
              quantidade: item.quantidade,
              valorUnit: item.valorUnit,
              valorTotal: item.valorTotal,
            })),
          },
        },
        include: { itens: true },
      })

      if (parsed.status === 'ativa') {
        await tx.lancamentoFinanceiro.create({
          data: {
            clienteId,
            mes: parsed.dataEmissao.getMonth() + 1,
            ano: parsed.dataEmissao.getFullYear(),
            tipo: parsed.tipo === 'saida' ? 'receita' : 'compra',
            categoria: parsed.tipo === 'saida' ? 'venda_mercadoria' : 'compra_mercadoria',
            valor: parsed.valorTotal,
            origem: 'nfe',
            origemId: created.id,
          },
        })
      }

      return created
    })
  } catch (e: unknown) {
    // Handle unique constraint violation (race condition on chaveAcesso)
    if (
      e instanceof Error &&
      'code' in e &&
      (e as { code: string }).code === 'P2002'
    ) {
      res.status(409).json({ error: 'nfe_duplicada', chaveAcesso: parsed.chaveAcesso })
      return
    }
    throw e // re-throw for global error handler
  }

  res.status(201).json({ nfe, alertas: [] })
}

export async function listarNfes(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { mes, ano, tipo, status } = req.query as Record<string, string | undefined>

  const where: Prisma.NfeWhereInput = { clienteId }
  if (tipo) where.tipo = tipo
  if (status) where.status = status
  if (mes && ano) {
    const m = Number(mes)
    const a = Number(ano)
    if (!Number.isInteger(m) || m < 1 || m > 12 || !Number.isInteger(a) || a < 2000 || a > 2100) {
      res.status(400).json({ error: 'mes e ano devem ser números válidos' })
      return
    }
    // Use UTC boundaries to match how Postgres stores timestamps
    where.dataEmissao = {
      gte: new Date(Date.UTC(a, m - 1, 1)),
      lt: new Date(Date.UTC(a, m, 1)),
    }
  }

  const nfes = await prisma.nfe.findMany({
    where,
    // xmlRaw excluded: potentially large blob not needed for list views
    select: {
      id: true,
      clienteId: true,
      chaveAcesso: true,
      cnpjEmitente: true,
      cnpjDestinatario: true,
      valorTotal: true,
      dataEmissao: true,
      cfop: true,
      tipo: true,
      status: true,
      criadoEm: true,
      itens: true,
    },
    orderBy: { dataEmissao: 'desc' },
  })
  res.json(nfes)
}
