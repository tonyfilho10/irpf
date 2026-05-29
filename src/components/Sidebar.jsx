import { NavLink, useLocation } from 'react-router-dom'
import { Users, Calculator, FileText, Search } from 'lucide-react'
import ClienteSelector from './ClienteSelector'

const MODULOS = [
  { label: 'CRM',        icon: Users,       path: '/crm',        ativo: true  },
  { label: 'Cúmplice',   icon: Calculator,  path: '/cumplice',   ativo: true  },
  { label: 'PERDCOMP',   icon: FileText,    path: '/perdcomp',   ativo: false },
  { label: 'FiscoCheck', icon: Search,      path: '/fiscocheck', ativo: false },
]

const CUMPLICE_SUBMENU = [
  { label: 'Dashboard',  path: '/cumplice'          },
  { label: 'NF-es',      path: '/cumplice/nfes'     },
  { label: 'Banco',      path: '/cumplice/banco'    },
  { label: 'Compras',    path: '/cumplice/compras'  },
  { label: 'Despesas',   path: '/cumplice/despesas' },
  { label: 'DRE',        path: '/cumplice/dre'      },
]

export default function Sidebar() {
  const location = useLocation()
  const emCumplice = location.pathname.startsWith('/cumplice')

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
            <div key={label}>
              <NavLink
                to={path}
                end={path !== '/cumplice'}
                className={({ isActive }) =>
                  [
                    'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                    isActive || (path === '/cumplice' && emCumplice)
                      ? 'bg-indigo-50 text-indigo-700 font-medium'
                      : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900',
                  ].join(' ')
                }
              >
                <Icon size={16} />
                {label}
              </NavLink>

              {/* Sub-nav do Cúmplice — só aparece quando está no módulo */}
              {path === '/cumplice' && emCumplice && (
                <div className="mt-0.5 pl-7 space-y-0.5">
                  {CUMPLICE_SUBMENU.map(({ label: subLabel, path: subPath }) => (
                    <NavLink
                      key={subPath}
                      to={subPath}
                      end
                      className={({ isActive }) =>
                        [
                          'block px-3 py-1.5 text-xs rounded-lg transition-colors',
                          isActive
                            ? 'text-indigo-600 font-medium bg-indigo-50'
                            : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50',
                        ].join(' ')
                      }
                    >
                      {subLabel}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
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
