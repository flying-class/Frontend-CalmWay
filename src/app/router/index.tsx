import { Navigate, Route, Routes } from 'react-router-dom'

import { RequireAuth, RequireGuest } from '@features/auth'

import { DashboardPage } from '../../pages/dashboard/ui/DashboardPage'
import { ClassDetailPage } from '../../pages/class-detail/ui/ClassDetailPage'
import { ClassesPage } from '../../pages/classes/ui/ClassesPage'
import { LoginPage } from '../../pages/login/ui/LoginPage'
import { DevAdminLoginPage } from '../../pages/dev-admin/ui/DevAdminLoginPage'
import { DevStudentLoginPage } from '../../pages/dev-student/ui/DevStudentLoginPage'
import { SubjectDetailPage } from '../../pages/subject-detail/ui/SubjectDetailPage'
import { SubjectsPage } from '../../pages/subjects/ui/SubjectsPage'
import { SettingsPage } from '../../pages/settings/ui/SettingsPage'
import { ForgotPasswordPage } from '../../pages/auth/ui/ForgotPasswordPage'
import { ResetPasswordPage } from '../../pages/auth/ui/ResetPasswordPage'
import { AdminClassesPage } from '../../pages/portal/ui/AdminClassesPage'
import { AdminCourseReviewPage } from '../../pages/portal/ui/AdminCourseReviewPage'
import { AdminFinancePage } from '../../pages/portal/ui/AdminFinancePage'
import { AdminKycReviewPage } from '../../pages/portal/ui/AdminKycReviewPage'
import { AdminOverviewPage } from '../../pages/portal/ui/AdminOverviewPage'
import { AdminPortalLayout } from '../../pages/portal/ui/AdminPortalLayout'
import { AdminSettingsPage } from '../../pages/portal/ui/AdminSettingsPage'
import { AdminUserDetailPage } from '../../pages/portal/ui/AdminUserDetailPage'
import { AdminUsersPage } from '../../pages/portal/ui/AdminUsersPage'
import { RegisterChoicePage } from '../../pages/register/ui/RegisterChoicePage'
import { RegisterStudentPage } from '../../pages/register/ui/RegisterStudentPage'
import { RegisterSuccessPage } from '../../pages/register/ui/RegisterSuccessPage'
import { RegisterTeacherPage } from '../../pages/register/ui/RegisterTeacherPage'
import { VerifyEmailPage } from '../../pages/register/ui/VerifyEmailPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<DashboardPage />} />
      <Route path="/dashboard" element={<DashboardPage />} />
      <Route path="/student/dashboard" element={<Navigate to="/dashboard" replace />} />
      <Route path="/dev/admin" element={<DevAdminLoginPage />} />
      <Route path="/dev/student" element={<DevStudentLoginPage />} />
      <Route path="/classes" element={<ClassesPage />} />
      <Route path="/classes/:classId" element={<ClassDetailPage />} />
      <Route
        path="/login"
        element={(
          <RequireGuest>
            <LoginPage />
          </RequireGuest>
        )}
      />
      <Route
        path="/register"
        element={(
          <RequireGuest>
            <RegisterChoicePage />
          </RequireGuest>
        )}
      />
      <Route
        path="/register/student"
        element={(
          <RequireGuest>
            <RegisterStudentPage />
          </RequireGuest>
        )}
      />
      <Route
        path="/register/teacher"
        element={(
          <RequireGuest>
            <RegisterTeacherPage />
          </RequireGuest>
        )}
      />
      <Route
        path="/register/success"
        element={(
          <RequireGuest>
            <RegisterSuccessPage />
          </RequireGuest>
        )}
      />
      <Route
        path="/forgot-password"
        element={(
          <RequireGuest>
            <ForgotPasswordPage />
          </RequireGuest>
        )}
      />
      <Route
        path="/auth/reset-password"
        element={(
          <RequireGuest>
            <ResetPasswordPage />
          </RequireGuest>
        )}
      />
      <Route path="/auth/verify" element={<VerifyEmailPage />} />
      <Route path="/verify-email" element={<Navigate to="/auth/verify" replace />} />
      <Route path="/subjects" element={<SubjectsPage />} />
      <Route path="/subjects/:subjectId" element={<SubjectDetailPage />} />
      <Route path="/settings" element={<SettingsPage />} />
      <Route
        path="/admin"
        element={(
          <RequireAuth allowedRoles={['ADMIN']}>
            <AdminPortalLayout />
          </RequireAuth>
        )}
      >
        <Route index element={<Navigate to="kyc" replace />} />
        <Route path="overview" element={<AdminOverviewPage />} />
        <Route path="kyc" element={<AdminKycReviewPage />} />
        <Route path="users" element={<AdminUsersPage />} />
        <Route path="users/:id" element={<AdminUserDetailPage />} />
        <Route path="finance" element={<AdminFinancePage />} />
        <Route path="finance/dashboard" element={<Navigate to="/admin/finance" replace />} />
        <Route path="settings" element={<AdminSettingsPage />} />
        <Route path="classes" element={<AdminClassesPage />} />
        <Route path="courses" element={<AdminCourseReviewPage />} />
        <Route path="courses/review" element={<Navigate to="/admin/courses" replace />} />
        <Route path="dashboard" element={<Navigate to="/admin/overview" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
