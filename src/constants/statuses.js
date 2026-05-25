export const STATUSES = [
  { key: 'aguardando_documentacao',    label: 'Aguardando Documentação',    color: 'bg-gray-100 text-gray-700 border-gray-200' },
  { key: 'documentacao_incompleta',    label: 'Documentação Incompleta',    color: 'bg-yellow-100 text-yellow-800 border-yellow-200' },
  { key: 'lancada_com_pendencia',      label: 'Lançada com Pendência',      color: 'bg-orange-100 text-orange-800 border-orange-200' },
  { key: 'concluida_para_conferencia', label: 'Concluída para Conferência', color: 'bg-purple-100 text-purple-800 border-purple-200' },
  { key: 'conferencia_ok',             label: 'Conferência OK',             color: 'bg-teal-100 text-teal-800 border-teal-200' },
  { key: 'transmitida',                label: 'Transmitida',                color: 'bg-blue-100 text-blue-800 border-blue-200' },
  { key: 'enviada_ao_cliente',         label: 'Enviada ao Cliente',         color: 'bg-green-100 text-green-800 border-green-200' },
]

export const STATUS_MAP = Object.fromEntries(STATUSES.map(s => [s.key, s]))
