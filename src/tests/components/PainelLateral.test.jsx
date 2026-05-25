import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { PainelLateral } from '../../components/PainelLateral'

const cliente = {
  id: 'abc-123',
  nome: 'Maria Santos',
  cpf: '987.654.321-00',
  observacoes: 'Pendência 2023',
}

describe('PainelLateral', () => {
  it('renderiza o nome do cliente', () => {
    render(
      <PainelLateral
        cliente={cliente}
        onFechar={vi.fn()}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn().mockResolvedValue([])}
      />
    )
    expect(screen.getByText('Maria Santos')).toBeInTheDocument()
  })

  it('chama onFechar ao clicar no botão fechar', () => {
    const onFechar = vi.fn()
    render(
      <PainelLateral
        cliente={cliente}
        onFechar={onFechar}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn().mockResolvedValue([])}
      />
    )
    fireEvent.click(screen.getByText('×'))
    expect(onFechar).toHaveBeenCalledOnce()
  })

  it('retorna null quando cliente é null', () => {
    const { container } = render(
      <PainelLateral
        cliente={null}
        onFechar={vi.fn()}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it('exibe as observações existentes', () => {
    render(
      <PainelLateral
        cliente={cliente}
        onFechar={vi.fn()}
        onUpdateObservacoes={vi.fn()}
        fetchHistorico={vi.fn().mockResolvedValue([])}
      />
    )
    expect(screen.getByDisplayValue('Pendência 2023')).toBeInTheDocument()
  })
})
