import { Router } from 'express'
import { authMiddleware } from '../middlewares/auth'
import { listarClientes, criarCliente } from '../controllers/clientes.controller'

export const clientesRouter = Router()

clientesRouter.get('/', authMiddleware, listarClientes)
clientesRouter.post('/', authMiddleware, criarCliente)
