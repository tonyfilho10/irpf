import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'
import { Prisma } from '@prisma/client'

export async function listarBanco(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { tipo, nfeId, dataInicio, dataFim } = req.query as Record<string, string | undefined>

  const where: Prisma.TransacaoBancariaWhereInput = { clienteId }
  if (tipo && ['credito', 'debito'].includes(tipo)) where.tipo = tipo
  if (nfeId === 'null') where.nfeId = null
  if (dataInicio || dataFim) {
    const dataFilter: Prisma.DateTimeFilter = {}
    if (dataInicio && !isNaN(Date.parse(dataInicio))) dataFilter.gte = new Date(dataInicio)
    if (dataFim && !isNaN(Date.parse(dataFim))) dataFilter.lte = new Date(dataFim)
    where.data = dataFilter
  }

  const transacoes = await prisma.transacaoBancaria.findMany({
    where,
    orderBy: { data: 'desc' },
  })
  res.json(transacoes)
}

const criarTransacaoSchema = z.object({
  data: z.string().refine(s => !isNaN(Date.parse(s)), { message: 'data inválida — use formato YYYY-MM-DD' }),
  descricao: z.string().min(1, 'descricao é obrigatória'),
  valor: z.number(),
  tipo: z.enum(['credito', 'debito']),
  categoria: z.string().optional(),
})

export async function criarTransacao(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarTransacaoSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const clienteId = req.clientePrime!.id
  const transacao = await prisma.transacaoBancaria.create({
    data: {
      clienteId,
      data: new Date(parsed.data.data),
      descricao: parsed.data.descricao,
      valor: parsed.data.valor,
      tipo: parsed.data.tipo,
      categoria: parsed.data.categoria ?? null,
    },
  })
  res.status(201).json(transacao)
}
