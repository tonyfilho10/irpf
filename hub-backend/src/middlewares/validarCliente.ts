import { Response, NextFunction } from 'express'
import { AuthRequest } from './auth'
import { prisma } from '../prisma'

export async function validarCliente(
  req: AuthRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  // clienteId pode vir de query string (GET) ou body (POST multipart)
  const clienteId = (req.query.clienteId as string) ?? req.body?.clienteId

  if (!clienteId) {
    res.status(400).json({ error: 'clienteId é obrigatório' })
    return
  }

  const cliente = await prisma.clientePrime.findFirst({
    where: { id: clienteId, usuarioId: req.userId },
  })

  if (!cliente) {
    res.status(403).json({ error: 'Acesso negado ou cliente não encontrado' })
    return
  }

  req.clientePrime = cliente
  next()
}
