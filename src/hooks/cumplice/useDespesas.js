import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useDespesas({ temComprovante } = {}) {
  const { clienteAtivo } = useCliente()
  const [despesas, setDespesas] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (temComprovante !== undefined) params.set('temComprovante', temComprovante)
    hubApi.get(`/cumplice/despesas?${params}`)
      .then(data => { setDespesas(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, temComprovante, trigger])

  return { despesas, loading, error, refetch: () => setTrigger(t => t + 1) }
}
