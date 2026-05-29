import { Outlet } from 'react-router-dom'
import Sidebar from '../components/Sidebar'
import { ClienteProvider } from '../context/ClienteContext'

export default function Hub() {
  return (
    <ClienteProvider>
      <div className="flex h-screen bg-gray-50 overflow-hidden">
        <Sidebar />
        <main className="flex-1 ml-56 overflow-y-auto">
          <Outlet />
        </main>
      </div>
    </ClienteProvider>
  )
}
