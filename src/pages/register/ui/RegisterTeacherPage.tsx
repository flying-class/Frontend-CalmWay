import { RegisterForm } from '@features/auth'

export function RegisterTeacherPage() {
  return (
    <RegisterForm
      title="Đăng ký Giáo viên"
      subtitle="Vui lòng cung cấp thông tin chính xác để bắt đầu hành trình giảng dạy."
      initialRole="LECTURER"
    />
  )
}
