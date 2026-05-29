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
    compra: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'cp1', clienteId: 'c1', fornecedor: 'Fornecedor ABC',
          valor: 300, data: new Date('2024-01-12T00:00:00.000Z'),
          temNota: false, nfeId: null,
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'cp2', clienteId: 'c1', fornecedor: 'Novo Fornecedor',
        valor: 150, data: new Date('2024-01-20T00:00:00.000Z'),
        temNota: false, nfeId: null,
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/compras', () => {
  it('retorna lista de compras do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/compras?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].fornecedor).toBe('Fornecedor ABC')
  })

  it('filtra temNota=false (compras sem nota)', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/compras?clienteId=c1&temNota=false')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.compra.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ temNota: false }),
      })
    )
  })
})

describe('POST /api/cumplice/compras', () => {
  it('cria compra e retorna 201', async () => {
    const res = await request(app)
      .post('/api/cumplice/compras')
      .set('Authorization', `Bearer ${token}`)
      .send({
        clienteId: 'c1',
        fornecedor: 'Novo Fornecedor',
        valor: 150,
        data: '2024-01-20',
        temNota: false,
      })
    expect(res.status).toBe(201)
    expect(res.body.id).toBe('cp2')
  })

  it('retorna 400 para valor negativo', async () => {
    const res = await request(app)
      .post('/api/cumplice/compras')
      .set('Authorization', `Bearer ${token}`)
      .send({ clienteId: 'c1', fornecedor: 'X', valor: -10, data: '2024-01-20' })
    expect(res.status).toBe(400)
  })
})
