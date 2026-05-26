import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi } from 'vitest'
import { ClienteRow } from '../../components/ClienteRow'

const cliente = {
  id: 'abc-123',
  nome: 'João Silva',
  cpf: '123.456.789-00',
  acesso_gov_br: 'senha',
  status: 'aguardando_documentacao',
  responsavel_id: 'uid-ana',
}

const profilesMap = { 'uid-ana': 'Ana' }

const wrap = (ui) => render(<table><tbody>{ui}</tbody></table>)

describe('ClienteRow', () => {
  it('exibe nome e CPF do cliente', () => {
    wrap(<ClienteRow cliente={cliente} onStatusChange={vi.fn()} onAbrirPainel={vi.fn()} />)
    expect(screen.getByText('João Silva')).toBeInTheDocument()
    expect(screen.getByText('123.456.789-00')).toBeInTheDocument()
  })

  it('chama onStatusChange com id e novo status ao mudar dropdown', () => {
    const onStatusChange = vi.fn()
    wrap(<ClienteRow cliente={cliente} onStatusChange={onStatusChange} onAbrirPainel={vi.fn()} />)
    fireEvent.change(screen.getByRole('combobox'), { target: { value: 'transmitida' } })
    expect(onStatusChange).toHaveBeenCalledWith('abc-123', 'transmitida')
  })

  it('chama onAbrirPainel com o cliente ao clicar em detalhes', () => {
    const onAbrirPainel = vi.fn()
    wrap(<ClienteRow cliente={cliente} onStatusChange={vi.fn()} onAbrirPainel={onAbrirPainel} />)
    fireEvent.click(screen.getByTitle('Ver detalhes'))
    expect(onAbrirPainel).toHaveBeenCalledWith(cliente)
  })

  it('exibe nome do responsável via profilesMap', () => {
    wrap(<ClienteRow cliente={cliente} profilesMap={profilesMap} onStatusChange={vi.fn()} onAbrirPainel={vi.fn()} />)
    expect(screen.getByText('Ana')).toBeInTheDocument()
  })
})
