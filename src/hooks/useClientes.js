import { useState, useEffect, useCallback, useMemo } from 'react'
import { supabase } from '../lib/supabase'

export function useClientes({ ano = 2026, status = null, responsavelId = null, busca = '' } = {}) {
  const [clientes, setClientes] = useState([])
  const [contagens, setContagens] = useState({})
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const fetchContagens = useCallback(async () => {
    const { data } = await supabase
      .from('clientes')
      .select('status')
      .eq('ano_referencia', ano)
    const map = {}
    for (const row of data ?? []) {
      map[row.status] = (map[row.status] ?? 0) + 1
    }
    setContagens(map)
  }, [ano])

  const fetchClientes = useCallback(async () => {
    setLoading(true)
    let query = supabase
      .from('clientes')
      .select('*')
      .eq('ano_referencia', ano)
      .order('nome')

    if (status) query = query.eq('status', status)
    if (responsavelId) query = query.eq('responsavel_id', responsavelId)

    const { data, error: fetchError } = await query
    setClientes(data ?? [])
    setError(fetchError)
    setLoading(false)
  }, [ano, status, responsavelId])

  useEffect(() => { fetchClientes(); fetchContagens() }, [fetchClientes, fetchContagens])

  // profiles(nome) join omitted: no direct FK between clientes.responsavel_id and profiles.id
  const clientesFiltrados = useMemo(() => {
    const termo = busca.trim().toLowerCase()
    if (!termo) return clientes
    return clientes.filter(c =>
      c.nome?.toLowerCase().includes(termo) ||
      c.cpf?.toLowerCase().includes(termo)
    )
  }, [clientes, busca])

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

  async function addCliente({ nome, cpf, acesso_gov_br, status: statusInicial, responsavel_id }) {
    const { error } = await supabase.from('clientes').insert({
      nome: nome.trim(),
      cpf: (cpf || '').trim(),
      acesso_gov_br: acesso_gov_br || 'nao_tem',
      ano_referencia: ano,
      status: statusInicial || 'aguardando_documentacao',
      responsavel_id: responsavel_id || null,
    })
    if (!error) await fetchClientes()
    return { error }
  }

  async function updateCliente(clienteId, { nome, cpf, acesso_gov_br, status: novoStatus, responsavel_id }) {
    const { error } = await supabase.from('clientes')
      .update({
        nome: nome.trim(),
        cpf: (cpf || '').trim(),
        acesso_gov_br: acesso_gov_br || 'nao_tem',
        status: novoStatus,
        responsavel_id: responsavel_id || null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', clienteId)
    if (!error) await fetchClientes()
    return { error }
  }

  async function updatePagamento(clienteId, { valor_cobrado, pago }) {
    const { error } = await supabase.from('clientes')
      .update({ valor_cobrado, pago, updated_at: new Date().toISOString() })
      .eq('id', clienteId)
    if (!error) await fetchClientes()
    return { error }
  }

  async function deleteCliente(clienteId) {
    const { error } = await supabase.from('clientes').delete().eq('id', clienteId)
    if (!error) {
      await fetchClientes()
      await fetchContagens()
    }
    return { error }
  }

  return { clientes: clientesFiltrados, contagens, loading, error, updateStatus, fetchHistorico, updateObservacoes, addCliente, updateCliente, deleteCliente, updatePagamento, refetch: fetchClientes }
}
