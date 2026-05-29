import { Router } from 'express'
import multer from 'multer'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { listarNfes, uploadNfe } from '../../controllers/cumplice/nfe.controller'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.xml')) {
      cb(null, true)
    } else {
      cb(new Error('Apenas arquivos XML são aceitos'))
    }
  },
})

export const nfeRouter = Router()

nfeRouter.get('/', authMiddleware, validarCliente, listarNfes)
// POST: multer must run before validarCliente so req.body is populated from multipart form
nfeRouter.post('/', authMiddleware, upload.single('arquivo'), validarCliente, uploadNfe)
