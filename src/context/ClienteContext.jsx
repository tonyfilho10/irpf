import { createContext, useContext, useEffect, useState } from 'react'
import { hubApi } from '../lib/hubApi'

const ClienteContext = createContext(null)

export function ClienteProvider({ children }) {
  const [clientes, setClientes] = useState([])
  const [clienteAtivo, setClienteAtivoState] = useState(() => {
    try {
      const stored = localStorage.getItem('hub_cliente_ativo')
      return stored ? JSON.parse(stored) : null
    } catch {
      return null
    }
  })
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    hubApi
      .get('/clientes')
      .then((data) => {
        setClientes(data)
        // If no active client saved, or saved one no longer in the list
        const aindaValido = data.find((c) => c.id === clienteAtivo?.id)
        if (!aindaValido && data.length > 0) {
          const primeiro = data[0]
          setClienteAtivoState(primeiro)
          localStorage.setItem('hub_cliente_ativo', JSON.stringify(primeiro))
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [])

  function setClienteAtivo(cliente) {
    setClienteAtivoState(cliente)
    localStorage.setItem('hub_cliente_ativo', JSON.stringify(cliente))
  }

  return (
    <ClienteContext.Provider value={{ clientes, clienteAtivo, setClienteAtivo, loading }}>
      {children}
    </ClienteContext.Provider>
  )
}

export function useCliente() {
  const ctx = useContext(ClienteContext)
  if (!ctx) throw new Error('useCliente deve ser usado dentro de <ClienteProvider>')
  return ctx
}
