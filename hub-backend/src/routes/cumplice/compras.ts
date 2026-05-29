import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarCompras, criarCompra } from '../../controllers/cumplice/compras.controller'

export const comprasRouter = Router()

comprasRouter.get('/', authMiddleware, validarCliente, listarCompras)
comprasRouter.post('/', authMiddleware, validarCliente, criarCompra)
