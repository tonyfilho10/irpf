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
    nfe: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'nfe-1',
          chaveAcesso: '35240112345678000195550010000001231123456780',
          valorTotal: 150,
          tipo: 'saida',
          status: 'ativa',
          dataEmissao: new Date('2024-01-15T10:30:00.000Z'),
          itens: [],
        },
      ]),
    },
  },
}))

const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)
beforeEach(() => vi.clearAllMocks())

describe('GET /api/cumplice/nfe', () => {
  it('retorna 401 sem token', async () => {
    const res = await request(app).get('/api/cumplice/nfe?clienteId=c1')
    expect(res.status).toBe(401)
  })

  it('retorna lista de NF-es do cliente', async () => {
    const res = await request(app)
      .get('/api/cumplice/nfe?clienteId=c1')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].id).toBe('nfe-1')
  })

  it('passa clienteId validado para o Prisma', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/nfe?clienteId=c1&mes=1&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.nfe.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ clienteId: 'c1' }),
      })
    )
  })

  it('aplica filtro dataEmissao com boundaries UTC corretos para mes/ano', async () => {
    const { prisma } = await import('../prisma')
    await request(app)
      .get('/api/cumplice/nfe?clienteId=c1&mes=1&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(vi.mocked(prisma.nfe.findMany)).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          dataEmissao: {
            gte: new Date(Date.UTC(2024, 0, 1)),
            lt: new Date(Date.UTC(2024, 1, 1)),
          },
        }),
      })
    )
  })

  it('retorna 400 para mes/ano inválidos', async () => {
    const res = await request(app)
      .get('/api/cumplice/nfe?clienteId=c1&mes=abc&ano=2024')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(400)
    expect(res.body.error).toBeTruthy()
  })
})
