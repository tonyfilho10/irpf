import { describe, it, expect } from 'vitest'
import request from 'supertest'
import jwt from 'jsonwebtoken'
import { app } from '../app'

const TEST_SECRET = 'test-secret-32-chars-minimum-len'
process.env.SUPABASE_JWT_SECRET = TEST_SECRET

describe('Auth Middleware — GET /api/clientes', () => {
  it('retorna 401 sem header Authorization', async () => {
    const res = await request(app).get('/api/clientes')
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token não fornecido')
  })

  it('retorna 401 com token inválido', async () => {
    const res = await request(app)
      .get('/api/clientes')
      .set('Authorization', 'Bearer token-invalido')
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token inválido ou expirado')
  })

  it('retorna 401 com token expirado', async () => {
    const token = jwt.sign({ sub: 'user-1' }, TEST_SECRET, { expiresIn: -1 })
    const res = await request(app)
      .get('/api/clientes')
      .set('Authorization', `Bearer ${token}`)
    expect(res.status).toBe(401)
    expect(res.body.error).toBe('Token inválido ou expirado')
  })
})
