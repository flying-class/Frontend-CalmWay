import { RegisterForm } from '@features/auth'

export function RegisterStudentPage() {
  return (
    <RegisterForm
      title="Đăng ký Học sinh"
      subtitle="Vui lòng cung cấp thông tin chính xác để bắt đầu hành trình học tập."
      initialRole="STUDENT"
    />
  )
}
