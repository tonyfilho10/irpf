import { Response } from 'express'
import { z } from 'zod'
import { AuthRequest } from '../middlewares/auth'
import { prisma } from '../prisma'

export async function listarClientes(req: AuthRequest, res: Response): Promise<void> {
  const clientes = await prisma.clientePrime.findMany({
    where: { usuarioId: req.userId },
    orderBy: { nome: 'asc' },
    select: { id: true, nome: true, cnpj: true, regime: true, segmento: true },
  })
  res.json(clientes)
}

const criarClienteSchema = z.object({
  nome: z.string().min(2),
  cnpj: z.string().length(14, 'CNPJ deve ter 14 dígitos (sem pontuação)'),
  regime: z.enum(['simples_nacional', 'lucro_presumido']),
  segmento: z.enum(['comercio', 'servicos', 'industria']),
})

export async function criarCliente(req: AuthRequest, res: Response): Promise<void> {
  const parsed = criarClienteSchema.safeParse(req.body)
  if (!parsed.success) {
    res.status(400).json({ error: parsed.error.flatten().fieldErrors })
    return
  }

  const cliente = await prisma.clientePrime.create({
    data: { ...parsed.data, usuarioId: req.userId },
  })
  res.status(201).json(cliente)
}
