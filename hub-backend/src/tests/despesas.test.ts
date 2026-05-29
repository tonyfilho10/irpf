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
    despesa: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'dp1', clienteId: 'c1', descricao: 'Aluguel',
          valor: 2000, data: new Date('2024-01-05T00:00:00.000Z'),
          temComprovante: false,
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'dp2', clienteId: 'c1', descricao: 'Internet',
        valor: 200, data: new Date('2024-01-10T00:00:00.000Z'),
        temComprovante: true,
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/despesas', () => {
  it('retorna lista de despesas do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/despesas?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].descricao).toBe('Aluguel')
  })

  it('filtra temComprovante=false (despesas sem comprovante)', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/despesas?clienteId=c1&temComprovante=false')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.despesa.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ temComprovante: false }),
      })
    )
  })
})

describe('POST /api/cumplice/despesas', () => {
  it('cria despesa e retorna 201', async () => {
    const res = await request(app)
      .post('/api/cumplice/despesas')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clienteId: 'c1',
        descricao: 'Internet',
        valor: 200,
        data: '2024-01-10',
        temComprovante: true,
      })
    expect(res.status).toBe(201)
    expect(res.body.id).toBe('dp2')
  })

  it('retorna 400 para valor negativo', async () => {
    const res = await request(app)
      .post('/api/cumplice/despesas')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteId: 'c1', descricao: 'X', valor: -50, data: '2024-01-10' })
    expect(res.status).toBe(400)
  })
})
