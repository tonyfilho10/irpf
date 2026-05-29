import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useCompras({ temNota } = {}) {
  const { clienteAtivo } = useCliente()
  const [compras, setCompras] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (temNota !== undefined) params.set('temNota', temNota)
    hubApi.get(`/cumplice/compras?${params}`)
      .then(data => { setCompras(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, temNota, trigger])

  return { compras, loading, error, refetch: () => setTrigger(t => t + 1) }
}
