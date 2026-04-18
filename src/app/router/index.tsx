import { Navigate, Route, Routes } from 'react-router-dom'

import { RequireAuth, RequireGuest } from '@features/auth'

import { ForgotPasswordPage } from '../../pages/auth/ui/ForgotPasswordPage'
import { ResetPasswordPage } from '../../pages/auth/ui/ResetPasswordPage'
import { LoginPage } from '../../pages/login/ui/LoginPage'
import { AdminClassesPage } from '../../pages/portal/ui/AdminClassesPage'
import { AdminCourseReviewPage } from '../../pages/portal/ui/AdminCourseReviewPage'
import { AdminFinancePage } from '../../pages/portal/ui/AdminFinancePage'
import { AdminKycReviewPage } from '../../pages/portal/ui/AdminKycReviewPage'
import { AdminOverviewPage } from '../../pages/portal/ui/AdminOverviewPage'
import { AdminPortalLayout } from '../../pages/portal/ui/AdminPortalLayout'
import { AdminSettingsPage } from '../../pages/portal/ui/AdminSettingsPage'
import { AdminUserDetailPage } from '../../pages/portal/ui/AdminUserDetailPage'
import { AdminUsersPage } from '../../pages/portal/ui/AdminUsersPage'
import { LecturerKycPendingPage } from '../../pages/portal/ui/LecturerKycPendingPage'
import { TeacherPortalLayout } from '../../pages/portal/ui/TeacherPortalLayout'
import {
  TeacherAiAssistantPage,
  TeacherClassesPage,
  TeacherMediaLibraryPage,
  TeacherNewsPage,
  TeacherOverviewPage,
  TeacherProfilePage,
  TeacherStudentsPage,
} from '../../pages/portal/ui/teacher'
import { TeacherKycPage } from '../../pages/portal/ui/TeacherKycPage'
import { StudentDashboardPage } from '../../pages/portal/ui/StudentDashboardPage'
import { RegisterSuccessPage } from '../../pages/register/ui/RegisterSuccessPage'
import { RegisterChoicePage } from '../../pages/register/ui/RegisterChoicePage'
import { RegisterStudentPage } from '../../pages/register/ui/RegisterStudentPage'
import { RegisterTeacherPage } from '../../pages/register/ui/RegisterTeacherPage'
import { VerifyEmailPage } from '../../pages/register/ui/VerifyEmailPage'

export function AppRouter() {
  return (
    <Routes>
      <Route path="/" element={<Navigate to="/admin" replace />} />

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

      <Route
        path="/dashboard"
        element={(
          <RequireAuth allowedRoles={['STUDENT']}>
            <StudentDashboardPage />
          </RequireAuth>
        )}
      />
      <Route path="/student/dashboard" element={<Navigate to="/dashboard" replace />} />

      <Route
        path="/lecturer/kyc-submit"
        element={(
          <RequireAuth allowedRoles={['LECTURER']}>
            <TeacherKycPage />
          </RequireAuth>
        )}
      />
      <Route
        path="/lecturer/kyc-pending"
        element={(
          <RequireAuth allowedRoles={['LECTURER']}>
            <LecturerKycPendingPage />
          </RequireAuth>
        )}
      />
      <Route path="/become-lecturer" element={<Navigate to="/lecturer/kyc-submit" replace />} />
      <Route path="/become-teacher" element={<Navigate to="/lecturer/kyc-submit" replace />} />
      <Route path="/teacher/onboarding" element={<Navigate to="/lecturer/kyc-submit" replace />} />
      <Route path="/kyc/submit" element={<Navigate to="/lecturer/kyc-submit" replace />} />

      <Route
        path="/instructor/dashboard"
        element={(
          <RequireAuth allowedRoles={['LECTURER']}>
            <TeacherPortalLayout />
          </RequireAuth>
        )}
      >
        <Route index element={<Navigate to="overview" replace />} />
        <Route path="overview" element={<TeacherOverviewPage />} />
        <Route path="profile" element={<TeacherProfilePage />} />
        <Route path="classes" element={<TeacherClassesPage />} />
        <Route path="students" element={<TeacherStudentsPage />} />
        <Route path="news" element={<TeacherNewsPage />} />
        <Route path="media" element={<TeacherMediaLibraryPage />} />
        <Route path="ai" element={<TeacherAiAssistantPage />} />
      </Route>
      <Route path="/teacher/dashboard" element={<Navigate to="/instructor/dashboard" replace />} />
      <Route path="/lecturer/dashboard" element={<Navigate to="/instructor/dashboard" replace />} />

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

