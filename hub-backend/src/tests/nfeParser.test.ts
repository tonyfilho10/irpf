import { describe, it, expect } from 'vitest'
import { readFileSync } from 'fs'
import { join } from 'path'
import { parseNfe } from '../services/cumplice/nfeParser'

const xmlValido = readFileSync(join(__dirname, 'fixtures/nfe-valida.xml'), 'utf-8')
const xmlCancelado = readFileSync(join(__dirname, 'fixtures/nfe-cancelada.xml'), 'utf-8')

describe('parseNfe', () => {
  it('extrai chaveAcesso com 44 dígitos', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.chaveAcesso).toHaveLength(44)
    expect(result.chaveAcesso).toBe('35240112345678000195550010000001231123456780')
  })

  it('extrai cnpj emitente e destinatário', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.cnpjEmitente).toBe('12345678000195')
    expect(result.cnpjDestinatario).toBe('98765432000111')
  })

  it('extrai valor total e data de emissão', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.valorTotal).toBe(150)
    expect(result.dataEmissao).toBeInstanceOf(Date)
    expect(result.dataEmissao.getFullYear()).toBe(2024)
  })

  it('classifica como saída quando emitente é o cliente', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.tipo).toBe('saida')
  })

  it('classifica como entrada quando destinatário é o cliente', () => {
    const result = parseNfe(xmlValido, '98765432000111')
    expect(result.tipo).toBe('entrada')
  })

  it('extrai itens corretamente', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.itens).toHaveLength(1)
    expect(result.itens[0].descricao).toBe('Produto Teste')
    expect(result.itens[0].cfop).toBe('5102')
    expect(result.itens[0].quantidade).toBe(10)
    expect(result.itens[0].valorTotal).toBe(150)
  })

  it('detecta NF cancelada (cStat=101)', () => {
    const result = parseNfe(xmlCancelado, '12345678000195')
    expect(result.status).toBe('cancelada')
  })

  it('NF ativa tem status ativa (cStat=100)', () => {
    const result = parseNfe(xmlValido, '12345678000195')
    expect(result.status).toBe('ativa')
  })

  it('lança erro para XML sem infNFe', () => {
    expect(() => parseNfe('<xml><invalido/></xml>', '12345678000195'))
      .toThrow('XML inválido: infNFe não encontrado')
  })

  it('lança erro para chave de acesso com tamanho errado', () => {
    const xmlComChaveErrada = xmlValido.replace(
      'NFe35240112345678000195550010000001231123456780',
      'NFe123CURTA'
    )
    expect(() => parseNfe(xmlComChaveErrada, '12345678000195'))
      .toThrow('Chave de acesso inválida: deve ter 44 dígitos')
  })
})
