import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useBanco({ tipo, nfeId, dataInicio, dataFim } = {}) {
  const { clienteAtivo } = useCliente()
  const [transacoes, setTransacoes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (tipo) params.set('tipo', tipo)
    if (nfeId !== undefined) params.set('nfeId', nfeId)
    if (dataInicio) params.set('dataInicio', dataInicio)
    if (dataFim) params.set('dataFim', dataFim)
    hubApi.get(`/cumplice/banco?${params}`)
      .then(data => { setTransacoes(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, tipo, nfeId, dataInicio, dataFim, trigger])

  return { transacoes, loading, error, refetch: () => setTrigger(t => t + 1) }
}
