import { Router } from 'express'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { getDre } from '../../controllers/cumplice/dre.controller'

export const dreRouter = Router()

dreRouter.get('/', authMiddleware, validarCliente, getDre)
