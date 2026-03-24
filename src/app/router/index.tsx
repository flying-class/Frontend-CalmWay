import { Navigate, Route, Routes } from 'react-router-dom'

import { DashboardPage } from '../../pages/dashboard/ui/DashboardPage'
import { LoginPage } from '../../pages/login/ui/LoginPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
