import { Router } from 'express'
import multer from 'multer'
import { authMiddleware } from '../../middlewares/auth'
import { validarCliente } from '../../middlewares/validarCliente'
import { uploadNfe } from '../../controllers/cumplice/nfe.controller'

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.originalname.toLowerCase().endsWith('.xml')) {
      cb(null, true)
    } else {
      cb(new Error('Apenas arquivos XML são aceitos'))
    }
  },
})

export const nfeRouter = Router()

// POST /api/cumplice/nfe
// Ordem: auth → multer (processa multipart) → validarCliente (lê req.body.clienteId) → uploadNfe
nfeRouter.post(
  '/',
  authMiddleware,
  upload.single('arquivo'),
  validarCliente,
  uploadNfe
)
