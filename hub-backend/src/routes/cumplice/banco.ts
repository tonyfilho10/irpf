import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarBanco, criarTransacao } from '../../controllers/cumplice/banco.controller'

export const bancoRouter = Router()

bancoRouter.get('/', authMiddleware, validarCliente, listarBanco)
bancoRouter.post('/', authMiddleware, validarCliente, criarTransacao)
