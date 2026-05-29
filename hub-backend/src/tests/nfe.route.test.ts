import { describe, it, expect, vi, beforeEach } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { readFileSync } from 'fs'
import { join } from 'path'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

const xmlFixture = readFileSync(join(__dirname, 'fixtures/nfe-valida.xml'))
const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET)

vi.mock('../prisma', () => ({
  prisma: {
    clientePrime: {
      findFirst: vi.fn().mockResolvedValue({
        id: 'c1',
        nome: 'Empresa Teste',
        cnpj: '12345678000195',
        regime: 'simples_nacional',
        segmento: 'comercio',
        usuarioId: 'user-1',
      }),
    },
    nfe: {
      findUnique: vi.fn().mockResolvedValue(null),
      create: vi.fn().mockResolvedValue({
        id: 'nfe-1',
        chaveAcesso: '35240112345678000195550010000001231123456780',
        valorTotal: 150,
        tipo: 'saida',
        status: 'ativa',
        itens: [],
      }),
    },
    lancamentoFinanceiro: {
      create: vi.fn().mockResolvedValue({ id: 'l1' }),
    },
    $transaction: vi.fn().mockImplementation(async (fn: (tx: any) => Promise<any>) => {
      // Execute the transaction function with mocked tx (use the same mock prisma)
      const { prisma } = await import('../prisma')
      return fn(prisma)
    }),
  },
}))

beforeEach(() => vi.clearAllMocks())

describe('POST /api/cumplice/nfe', () => {
  it('retorna 401 sem token', async () => {
    const res = await request(app).post('/api/cumplice/nfe')
    expect(res.status).toBe(401)
  })

  it('retorna 400 sem arquivo', async () => {
    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
      .field('clienteId', 'c1')

    expect(res.status).toBe(400)
    expect(res.body.error).toBe('Arquivo XML é obrigatório')
  })

  it('retorna 201 com XML válido e clienteId correto', async () => {
    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
      .field('clienteId', 'c1')
      .attach('arquivo', xmlFixture, { filename: 'nota.xml', contentType: 'text/xml' })

    expect(res.status).toBe(201)
    expect(res.body.nfe.id).toBe('nfe-1')
    expect(res.body.alertas).toEqual([])
  })

  it('retorna 409 para NF duplicada', async () => {
    const { prisma } = await import('../prisma')
    vi.mocked(prisma.nfe.findUnique).mockResolvedValueOnce({
      id: 'nfe-existente',
      chaveAcesso: '35240112345678000195550010000001231123456780',
    } as any)

    const res = await request(app)
      .post('/api/cumplice/nfe')
      .set('Authorization', `Bearer ${token}`)
      .field('clienteId', 'c1')
      .attach('arquivo', xmlFixture, { filename: 'nota.xml', contentType: 'text/xml' })

    expect(res.status).toBe(409)
    expect(res.body.error).toBe('nfe_duplicada')
  })
})
