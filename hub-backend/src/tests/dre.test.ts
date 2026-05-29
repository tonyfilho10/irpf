import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

vi.mock('../prisma', () => ({
  prisma: {
    clientePrime: {
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1', nome: 'Empresa Teste', cnpj: '12345678000195',
        regime: 'simples_nacional', segmento: 'comercio', usuarioId: 'user-1',
      }),
    },
    lancamentoFinanceiro: {
      findMany: vi.fn().mockResolvedValue([
        { tipo: 'receita', valor: 10000 },
        { tipo: 'receita', valor: 5000 },
        { tipo: 'compra', valor: 4000 },
        { tipo: 'despesa', valor: 2000 },
      ]),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/dre', () => {
  it('calcula DRE corretamente', async () => {
    const res = await request(app)
      .get('/api/cumplice/dre?clienteId=c1&mes=1&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.receitaTotal).toBe(15000)
    expect(res.body.totalCompras).toBe(4000)
    expect(res.body.totalDespesas).toBe(2000)
    expect(res.body.lucroBruto).toBe(9000)
    expect(res.body.margem).toBe(60)
  })

  it('retorna 400 sem mes e ano', async () => {
    const res = await request(app)
      .get('/api/cumplice/dre?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(400)
  })

  it('retorna margem 0 quando receitaTotal é 0', async () => {
    const { prisma } = await import('../prisma')
    vi.mocked(prisma.lancamentoFinanceiro.findMany).mockResolvedValueOnce([])
    const res = await request(app)
      .get('/api/cumplice/dre?clienteId=c1&mes=2&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body.receitaTotal).toBe(0)
    expect(res.body.margem).toBe(0)
  })
})
