import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute } from './components/ProtectedRoute'
import Login from './pages/Login'
import Hub from './pages/Hub'
import CRMDashboard from './pages/crm/Dashboard'
import CRMEquipe from './pages/crm/Equipe'
import CRMFinanceiro from './pages/crm/Financeiro'
import CRMImportacao from './pages/crm/Importacao'

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<Login />} />

          {/* Hub shell: todas as rotas protegidas ficam aqui */}
          <Route
            path="/"
            element={
              <ProtectedRoute>
                <Hub />
              </ProtectedRoute>
            }
          >
            {/* Redireciona / para /crm por padrão */}
            <Route index element={<Navigate to="/crm" replace />} />

            {/* Módulo CRM */}
            <Route path="crm" element={<CRMDashboard />} />
            <Route path="crm/equipe" element={<CRMEquipe />} />
            <Route path="crm/financeiro" element={<CRMFinanceiro />} />
            <Route path="crm/importacao" element={<CRMImportacao />} />

            {/* Módulo Cúmplice — placeholder até o Plano 2 */}
            <Route
              path="cumplice"
              element={
                <div className="p-6 text-gray-400 text-sm">
                  Módulo Cúmplice em construção — backend e parser NF-e prontos. 🚀
                </div>
              }
            />
          </Route>

          {/* Qualquer rota desconhecida vai para o hub */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </AuthProvider>
    </BrowserRouter>
  )
}
