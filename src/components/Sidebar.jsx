import { NavLink } from 'react-router-dom'
import { Users, Calculator, FileText, Search } from 'lucide-react'
import ClienteSelector from './ClienteSelector'

const MODULOS = [
  { label: 'CRM',        icon: Users,       path: '/crm',        ativo: true  },
  { label: 'Cúmplice',   icon: Calculator,  path: '/cumplice',   ativo: true  },
  { label: 'PERDCOMP',   icon: FileText,    path: '/perdcomp',   ativo: false },
  { label: 'FiscoCheck', icon: Search,      path: '/fiscocheck', ativo: false },
]

export default function Sidebar() {
  return (
    <aside className="w-56 bg-white border-r border-gray-100 flex flex-col h-screen fixed left-0 top-0 z-10">
      {/* Logo / título */}
      <div className="px-4 py-5 border-b border-gray-100">
        <span className="text-sm font-semibold text-gray-800 tracking-tight">
          Hub Contábil
        </span>
      </div>

      {/* Seletor de cliente */}
      <div className="px-4 py-3 border-b border-gray-100">
        <ClienteSelector />
      </div>

      {/* Navegação de módulos */}
      <nav className="flex-1 py-4 px-2 space-y-0.5 overflow-y-auto">
        {MODULOS.map(({ label, icon: Icon, path, ativo }) =>
          ativo ? (
            <NavLink
              key={label}
              to={path}
              className={({ isActive }) =>
                [
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                  isActive
                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                ].join(' ')
              }
            >
              <Icon size={16} />
              {label}
            </NavLink>
          ) : (
            <div
              key={label}
              title="Em breve"
              className="flex items-center gap-3 px-3 py-2 rounded-lg text-sm text-gray-400 opacity-50 cursor-not-allowed select-none"
            >
              <Icon size={16} />
              {label}
              <span className="ml-auto text-[9px] bg-gray-100 text-gray-400 px-1.5 py-0.5 rounded font-medium">
                breve
              </span>
            </div>
          )
        )}
      </nav>
    </aside>
  )
}
