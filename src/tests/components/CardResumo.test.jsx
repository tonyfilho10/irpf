import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { CardResumo } from '../../components/CardResumo'

describe('CardResumo', () => {
  it('exibe contagem e label do status', () => {
    render(<CardResumo statusKey="transmitida" count={42} onClick={vi.fn()} ativo={false} />)
    expect(screen.getByText('42')).toBeInTheDocument()
    expect(screen.getByText('Transmitida')).toBeInTheDocument()
  })

  it('chama onClick ao ser clicado', () => {
    const onClick = vi.fn()
    render(<CardResumo statusKey="transmitida" count={5} onClick={onClick} ativo={false} />)
    fireEvent.click(screen.getByRole('button'))
    expect(onClick).toHaveBeenCalledOnce()
  })

  it('aplica classe border-blue-500 quando ativo=true', () => {
    render(<CardResumo statusKey="transmitida" count={5} onClick={vi.fn()} ativo={true} />)
    expect(screen.getByRole('button')).toHaveClass('border-blue-500')
  })

  it('retorna null para status desconhecido', () => {
    const { container } = render(<CardResumo statusKey="nao_existe" count={0} onClick={vi.fn()} ativo={false} />)
    expect(container).toBeEmptyDOMElement()
  })
})
