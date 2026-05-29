import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarDespesas, criarDespesa } from '../../controllers/cumplice/despesas.controller'

export const despesasRouter = Router()

despesasRouter.get('/', authMiddleware, validarCliente, listarDespesas)
despesasRouter.post('/', authMiddleware, validarCliente, criarDespesa)
