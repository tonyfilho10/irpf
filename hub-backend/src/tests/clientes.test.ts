import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

vi.mock('../prisma', () => ({
  prisma: {
    clientePrime: {
      findMany: vi.fn().mockResolvedValue([
        {
          id: 'c1',
          nome: 'Comercio Teste LTDA',
          cnpj: '12345678000195',
          regime: 'simples_nacional',
          segmento: 'comercio',
          usuarioId: 'user-id-1',
        },
      ]),
      create: vi.fn().mockResolvedValue({
        id: 'c2',
        nome: 'Nova Empresa ME',
        cnpj: '98765432000111',
        regime: 'lucro_presumido',
        segmento: 'servicos',
        usuarioId: 'user-id-1',
      }),
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1',
        nome: 'Comercio Teste LTDA',
        cnpj: '12345678000195',
        regime: 'simples_nacional',
        segmento: 'comercio',
        usuarioId: 'user-id-1',
      }),
    },
  },
}))

const token = jwt.sign({ sub: 'user-id-1' }, TEST_SECRET)

beforeEach(() => vi.clearAllMocks())

describe('GET /api/clientes', () => {
  it('retorna lista de clientes do usuário autenticado', async () => {
    const res = await request(app)
      .get('/api/clientes')
      .set('Authorization', `Bearer ${token}`)

    expect(res.status).toBe(200)
    expect(res.body).toHaveLength(1)
    expect(res.body[0].nome).toBe('Comercio Teste LTDA')
  })
})

describe('POST /api/clientes', () => {
  it('cria novo cliente e retorna 201', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${token}`)
      .send({
        nome: 'Nova Empresa ME',
        cnpj: '98765432000111',
        regime: 'lucro_presumido',
        segmento: 'servicos',
      })

    expect(res.status).toBe(201)
    expect(res.body.nome).toBe('Nova Empresa ME')
  })

  it('retorna 400 para CNPJ inválido (menos de 14 dígitos)', async () => {
    const res = await request(app)
      .post('/api/clientes')
      .set('Authorization', `Bearer ${token}`)
      .send({ nome: 'Empresa', cnpj: '123', regime: 'simples_nacional', segmento: 'comercio' })

    expect(res.status).toBe(400)
  })
})
