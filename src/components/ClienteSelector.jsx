import { useCliente } from '../context/ClienteContext'

export default function ClienteSelector() {
  const { clientes, clienteAtivo, setClienteAtivo, loading } = useCliente()

  if (loading) {
    return <p className="text-xs text-gray-400">Carregando clientes...</p>
  }

  if (!clientes.length) {
    return <p className="text-xs text-gray-400 italic">Nenhum cliente cadastrado</p>
  }

  return (
    <div>
      <label className="block text-[10px] font-semibold text-gray-400 uppercase tracking-wider mb-1">
        Cliente ativo
      </label>
      <select
        value={clienteAtivo?.id ?? ''}
        onChange={(e) => {
          const c = clientes.find((c) => c.id === e.target.value)
          if (c) setClienteAtivo(c)
        }}
        className="w-full text-sm text-gray-800 bg-gray-50 border border-gray-200 rounded-lg px-2 py-1.5 focus:outline-none focus:ring-1 focus:ring-indigo-400 cursor-pointer"
      >
        {clientes.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
      {clienteAtivo && (
        <p className="mt-1 text-[10px] text-gray-400 truncate">
          CNPJ {clienteAtivo.cnpj} · {clienteAtivo.regime.replace('_', ' ')}
        </p>
      )}
    </div>
  )
}
