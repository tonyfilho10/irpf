import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import Login from './pages/Login'
import Hub from './pages/Hub'
import CRMDashboard from './pages/crm/Dashboard'
import CRMEquipe from './pages/crm/Equipe'
import CRMFinanceiro from './pages/crm/Financeiro'
import CRMImportacao from './pages/crm/Importacao'
import CumpliceDashboard from './pages/cumplice/CumpliceDashboard'
import CumpliceNfes from './pages/cumplice/Nfes'
import CumpliceBanco from './pages/cumplice/Banco'
import CumpliceCompras from './pages/cumplice/Compras'
import CumpliceDespesas from './pages/cumplice/Despesas'
import CumpliceDre from './pages/cumplice/Dre'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Hub />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/crm" replace />} />

            {/* Módulo CRM */}
            <Route path="crm" element={<CRMDashboard />} />
            <Route path="crm/equipe" element={<CRMEquipe />} />
            <Route path="crm/financeiro" element={<CRMFinanceiro />} />
            <Route path="crm/importacao" element={<CRMImportacao />} />

            {/* Módulo Cúmplice */}
            <Route path="cumplice" element={<CumpliceDashboard />} />
            <Route path="cumplice/nfes" element={<CumpliceNfes />} />
            <Route path="cumplice/banco" element={<CumpliceBanco />} />
            <Route path="cumplice/compras" element={<CumpliceCompras />} />
            <Route path="cumplice/despesas" element={<CumpliceDespesas />} />
            <Route path="cumplice/dre" element={<CumpliceDre />} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
