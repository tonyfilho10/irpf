import { render, screen } from '@testing-library/react'
import { describe, it, expect } from 'vitest'
import { StatusBadge } from '../../components/StatusBadge'

describe('StatusBadge', () => {
  it('renderiza o label para status conhecido', () => {
    render(<StatusBadge status="aguardando_documentacao" />)
    expect(screen.getByText('Aguardando Documentação')).toBeInTheDocument()
  })

  it('renderiza nada para status desconhecido', () => {
    const { container } = render(<StatusBadge status="nao_existe" />)
    expect(container).toBeEmptyDOMElement()
  })

  it('renderiza Conferência OK', () => {
    render(<StatusBadge status="conferencia_ok" />)
    expect(screen.getByText('Conferência OK')).toBeInTheDocument()
  })

  it('renderiza Enviada ao Cliente', () => {
    render(<StatusBadge status="enviada_ao_cliente" />)
    expect(screen.getByText('Enviada ao Cliente')).toBeInTheDocument()
  })
})
