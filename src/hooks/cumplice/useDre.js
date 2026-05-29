import { useState, useEffect } from 'react'
import { hubApi } from '../../lib/hubApi'
import { useCliente } from '../../context/ClienteContext'

export function useDre({ mes, ano } = {}) {
  const { clienteAtivo } = useCliente()
  const [dre, setDre] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  useEffect(() => {
    if (!clienteAtivo || !mes || !ano) { setLoading(false); return }
    setLoading(true)
    const params = new URLSearchParams({
      clienteId: clienteAtivo.id,
      mes: String(mes),
      ano: String(ano),
    })
    hubApi.get(`/cumplice/dre?${params}`)
      .then(data => { setDre(data); setError(null) })
      .catch(err => setError(err.message))
      .finally(() => setLoading(false))
  }, [clienteAtivo?.id, mes, ano])

  return { dre, loading, error }
}
