import { Response } from 'express'
import { z } from 'zod'
import { Prisma } from '@prisma/client'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'

export async function listarDespesas(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { temComprovante } = req.query as Record<string, string | undefined>

  const where: Prisma.DespesaWhereInput = { clienteId }
  if (temComprovante === 'true') where.temComprovante = true
  if (temComprovante === 'false') where.temComprovante = false

  const despesas = await prisma.despesa.findMany({
    where,
    orderBy: { data: 'desc' },
  })
  res.json(despesas)
}

const criarDespesaSchema = z.object({
  descricao: z.string().min(1, 'descricao é obrigatória'),
  valor: z.number().positive('valor deve ser positivo'),
  data: z.string().refine(s => !isNaN(Date.parse(s)), { message: 'data inválida — use formato YYYY-MM-DD' }),
  temComprovante: z.boolean().default(false),
})

export async function criarDespesa(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarDespesaSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const clienteId = req.clientePrime!.id
  const despesa = await prisma.despesa.create({
    data: {
      clienteId,
      descricao: parsed.data.descricao,
      valor: parsed.data.valor,
      data: new Date(parsed.data.data),
      temComprovante: parsed.data.temComprovante,
    },
  })
  res.status(201).json(despesa)
}
