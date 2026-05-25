import { useState, useEffect, useCallback } from 'react'
import { supabase } from '../lib/supabase'

export function useClientes({ ano = 2026, status = null, responsavelId = null, busca = '' } = {}) {
  const [clientes, setClientes] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchClientes = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('clientes')
      .select('*, profiles(nome)')
      .eq('ano_referencia', ano)
      .order('nome')

    if (status) query = query.eq('status', status)
    if (responsavelId) query = query.eq('responsavel_id', responsavelId)
    if (busca.trim()) query = query.or(`nome.ilike.%${busca}%,cpf.ilike.%${busca}%`)

    const { data, error: fetchError } = await query
    setClientes(data ?? [])
    setError(fetchError)
    setLoading(false)
  }, [ano, status, responsavelId, busca])

  useEffect(() => { fetchClientes() }, [fetchClientes])

  async function updateStatus(clienteId, novoStatus) {
    const { data: { user } } = await supabase.auth.getUser()
    const cliente = clientes.find(c => c.id === clienteId)

    await supabase.from('clientes')
      .update({ status: novoStatus, updated_at: new Date().toISOString() })
      .eq('id', clienteId)

    await supabase.from('historico_status').insert({
      cliente_id: clienteId,
      status_anterior: cliente?.status ?? null,
      status_novo: novoStatus,
      usuario_id: user.id,
    })

    await fetchClientes()
  }

  async function fetchHistorico(clienteId) {
    const { data } = await supabase
      .from('historico_status')
      .select('*, profiles(nome)')
      .eq('cliente_id', clienteId)
      .order('created_at', { ascending: false })
    return data ?? []
  }

  async function updateObservacoes(clienteId, observacoes) {
    await supabase.from('clientes')
      .update({ observacoes, updated_at: new Date().toISOString() })
      .eq('id', clienteId)
    await fetchClientes()
  }

  return { clientes, loading, error, updateStatus, fetchHistorico, updateObservacoes, refetch: fetchClientes }
}
