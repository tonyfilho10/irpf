import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useNfes({ mes, ano, tipo, status } = {}) {
  const { clienteAtivo } = useCliente()
  const [nfes, setNfes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [trigger, setTrigger] = useState(0)

  useEffect(() => {
    if (!clienteAtivo) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({ clienteId: clienteAtivo.id })
    if (mes) params.set('mes', String(mes))
    if (ano) params.set('ano', String(ano))
    if (tipo) params.set('tipo', tipo)
    if (status) params.set('status', status)
    hubApi.get(`/cumplice/nfe?${params}`)
      .then(data => { setNfes(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, mes, ano, tipo, status, trigger])

  return { nfes, loading, error, refetch: () => setTrigger(t => t + 1) }
}
