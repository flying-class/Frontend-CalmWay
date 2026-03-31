import { Navigate, Outlet, useLocation } from 'react-router-dom';

export function TeacherRouteGuard() {
  const location = useLocation();
  const userStr = localStorage.getItem('auth_user');
  
  if (!userStr) {
    return <Navigate to="/login" replace />;
  }

  const user = JSON.parse(userStr);
  
  if (user.role !== 'teacher' && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  const kyc = user.kyc_status;
  const currentPath = location.pathname;

  if (kyc === 'NEW' || kyc === 'REJECTED' || kyc === 'PENDING') {
    // Ép sang trang tổng KYC (Form hoặc Pending Screen)
    if (currentPath !== '/teacher/kyc') {
      return <Navigate to="/teacher/kyc" replace />;
    }
  } else if (kyc === 'APPROVED') {
    // Nếu được duyệt mà cố tình vào lại trang xin việc KYC -> Đá ra trang chủ Dashboard
    if (currentPath === '/teacher/kyc') {
      return <Navigate to="/teacher" replace />;
    }
  }

  // Cho phép truy cập route con (Layout/Page) bên trong
  return <Outlet />;
}
