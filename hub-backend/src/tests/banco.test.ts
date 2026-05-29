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
    transacaoBancaria: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'tb1', clienteId: 'c1',
          data: new Date('2024-01-10T00:00:00.000Z'),
          descricao: 'Venda produto', valor: 500, tipo: 'credito', nfeId: null,
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'tb2', clienteId: 'c1',
        data: new Date('2024-01-15T00:00:00.000Z'),
        descricao: 'Compra insumo', valor: -200, tipo: 'debito', nfeId: null,
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/banco', () => {
  it('retorna lista de transações do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/banco?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].tipo).toBe('credito')
  })

  it('filtra nfeId=null (receita não declarada)', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/banco?clienteId=c1&nfeId=null')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.transacaoBancaria.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ nfeId: null }),
      })
    )
  })
})

describe('POST /api/cumplice/banco', () => {
  it('cria transação e retorna 201', async () => {
    const res = await request(app)
      .post('/api/cumplice/banco')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clienteId: 'c1',
        data: '2024-01-15',
        descricao: 'Compra insumo',
        valor: -200,
        tipo: 'debito',
      })
    expect(res.status).toBe(201)
    expect(res.body.id).toBe('tb2')
  })

  it('retorna 400 para dados inválidos (sem tipo)', async () => {
    const res = await request(app)
      .post('/api/cumplice/banco')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteId: 'c1', descricao: 'Sem tipo e valor' })
    expect(res.status).toBe(400)
  })
})
