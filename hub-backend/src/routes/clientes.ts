import { Router } from 'express'
import { authMiddleware } from '../middlewares/auth'

export const clientesRouter = Router()

// Stub with auth — full implementation in Task 5
clientesRouter.get('/', authMiddleware, (_req, res) => {
  res.json([])
})
clientesRouter.post('/', authMiddleware, (_req, res) => {
  res.status(201).json({})
})
