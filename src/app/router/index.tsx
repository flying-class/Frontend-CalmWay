import { Navigate, Route, Routes } from 'react-router-dom'

import { DashboardPage } from '../../pages/dashboard/ui/DashboardPage'
import { LoginPage } from '../../pages/login/ui/LoginPage'
import { RegisterPage } from '../../pages/register/ui/RegisterPage'
import { TeacherLayout } from '../../app/layouts/TeacherLayout'
import { TeacherDashboardPage } from '../../pages/teacher/dashboard'
import { TeacherRouteGuard } from '../../app/providers/TeacherRouteGuard'
import { TeacherKYCPage } from '../../pages/teacher/kyc'
import { TeacherProfilePage } from '../../pages/teacher/profile'
import { TeacherClassesPage } from '../../pages/teacher/classes'
import { TeacherClassDetailPage } from '../../pages/teacher/class-detail'
import { TeacherReviewsPage } from '../../pages/teacher/reviews'
import { TeacherStudentsPage } from '../../pages/teacher/students'
import { TeacherFinancePage } from '../../pages/teacher/finance'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      
      {/* Teacher Portal luồng riêng biệt được bảo vệ nghiêm ngặt bằng Router Guard */}
      <Route path="/teacher" element={<TeacherRouteGuard />}>
        {/* Nếu đã Approved, render Layout & Menu */}
        <Route element={<TeacherLayout />}>
          <Route index element={<TeacherDashboardPage />} />
          <Route path="profile" element={<TeacherProfilePage />} />
          <Route path="classes" element={<TeacherClassesPage />} />
          <Route path="classes/:classId/detail" element={<TeacherClassDetailPage />} />
          <Route path="reviews" element={<TeacherReviewsPage />} />
          <Route path="students" element={<TeacherStudentsPage />} />
          <Route path="finance" element={<TeacherFinancePage />} />
        </Route>

        {/* Nếu chưa Approved, ép truy cập màn KYC (Form / Pending) */}
        <Route path="kyc" element={<TeacherKYCPage />} />
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
