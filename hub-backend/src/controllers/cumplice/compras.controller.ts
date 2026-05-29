import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../../middlewares/auth'
import { prisma } from '../../prisma'
import { Prisma } from '@prisma/client'

export async function listarCompras(req: AuthRequest, res: Response): Promise<void> {
  const clienteId = req.clientePrime!.id
  const { temNota } = req.query as Record<string, string | undefined>

  const where: Prisma.CompraWhereInput = { clienteId }
  if (temNota === 'true') where.temNota = true
  if (temNota === 'false') where.temNota = false

  const compras = await prisma.compra.findMany({
    where,
    orderBy: { data: 'desc' },
  })
  res.json(compras)
}

const criarCompraSchema = z.object({
  fornecedor: z.string().min(1, 'fornecedor é obrigatório'),
  valor: z.number().positive('valor deve ser positivo'),
  data: z.string().refine(s => !isNaN(Date.parse(s)), { message: 'data inválida — use formato YYYY-MM-DD' }),
  temNota: z.boolean().default(false),
  nfeId: z.string().optional(),
})

export async function criarCompra(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarCompraSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }
  const clienteId = req.clientePrime!.id
  const compra = await prisma.compra.create({
    data: {
      clienteId,
      fornecedor: parsed.data.fornecedor,
      valor: parsed.data.valor,
      data: new Date(parsed.data.data),
      temNota: parsed.data.temNota,
      nfeId: parsed.data.nfeId ?? null,
    },
  })
  res.status(201).json(compra)
}
