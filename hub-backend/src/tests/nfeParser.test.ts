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

  it('extrai múltiplos itens quando det é um array', () => {
    const xmlMultiItem = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc>
  <NFe>
    <infNFe Id="NFe35240312345678000195550010000001251123456782">
      <ide><dhEmi>2024-03-01T10:00:00-03:00</dhEmi></ide>
      <emit><CNPJ>12345678000195</CNPJ></emit>
      <dest><CNPJ>98765432000111</CNPJ></dest>
      <det nItem="1">
        <prod><xProd>Item 1</xProd><CFOP>5102</CFOP><qCom>2.0000</qCom><vUnCom>10.0000</vUnCom><vProd>20.00</vProd></prod>
      </det>
      <det nItem="2">
        <prod><xProd>Item 2</xProd><CFOP>5102</CFOP><qCom>3.0000</qCom><vUnCom>5.0000</vUnCom><vProd>15.00</vProd></prod>
      </det>
      <total><ICMSTot><vNF>35.00</vNF></ICMSTot></total>
    </infNFe>
  </NFe>
  <protNFe><infProt><cStat>100</cStat></infProt></protNFe>
</nfeProc>`

    const result = parseNfe(xmlMultiItem, '12345678000195')
    expect(result.itens).toHaveLength(2)
    expect(result.itens[0].descricao).toBe('Item 1')
    expect(result.itens[1].descricao).toBe('Item 2')
  })

  it('lança erro para XML sem data de emissão', () => {
    const xmlSemData = `<?xml version="1.0" encoding="UTF-8"?>
<nfeProc>
  <NFe>
    <infNFe Id="NFe35240412345678000195550010000001261123456783">
      <ide></ide>
      <emit><CNPJ>12345678000195</CNPJ></emit>
      <dest><CNPJ>98765432000111</CNPJ></dest>
      <det nItem="1">
        <prod><xProd>Produto</xProd><CFOP>5102</CFOP><qCom>1.0000</qCom><vUnCom>10.0000</vUnCom><vProd>10.00</vProd></prod>
      </det>
      <total><ICMSTot><vNF>10.00</vNF></ICMSTot></total>
    </infNFe>
  </NFe>
  <protNFe><infProt><cStat>100</cStat></infProt></protNFe>
</nfeProc>`

    expect(() => parseNfe(xmlSemData, '12345678000195'))
      .toThrow('XML inválido: data de emissão ausente ou inválida')
  })
})
