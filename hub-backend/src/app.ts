import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import { clientesRouter } from './routes/clientes'
import { nfeRouter } from './routes/cumplice/nfe'
import { bancoRouter } from './routes/cumplice/banco'
import { comprasRouter } from './routes/cumplice/compras'
import { despesasRouter } from './routes/cumplice/despesas'
import { dreRouter } from './routes/cumplice/dre'
import { errorHandler } from './middlewares/errorHandler'

export const app = express()

app.use(cors({
  origin: process.env.FRONTEND_URL ?? 'http://localhost:5173',
  credentials: true,
}))
app.use(express.json())
app.use(cookieParser())

app.get('/health', (_req, res) => {
  res.json({ ok: true, ts: new Date().toISOString() })
})

app.use('/api/clientes', clientesRouter)
app.use('/api/cumplice/nfe', nfeRouter)
app.use('/api/cumplice/banco', bancoRouter)
app.use('/api/cumplice/compras', comprasRouter)
app.use('/api/cumplice/despesas', despesasRouter)
app.use('/api/cumplice/dre', dreRouter)

app.use(errorHandler)
