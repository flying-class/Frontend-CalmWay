import { Navigate, Route, Routes } from 'react-router-dom'

import { DashboardPage } from '../../pages/dashboard/ui/DashboardPage'
import { ClassDetailPage } from '../../pages/class-detail/ui/ClassDetailPage'
import { ClassesPage } from '../../pages/classes/ui/ClassesPage'
import { LoginPage } from '../../pages/login/ui/LoginPage'
import { SubjectDetailPage } from '../../pages/subject-detail/ui/SubjectDetailPage'
import { SubjectsPage } from '../../pages/subjects/ui/SubjectsPage'
import { SettingsPage } from '../../pages/settings/ui/SettingsPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/classes" element={<ClassesPage />} />
      <Route path="/classes/:classId" element={<ClassDetailPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/subjects" element={<SubjectsPage />} />
      <Route path="/subjects/:subjectId" element={<SubjectDetailPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
