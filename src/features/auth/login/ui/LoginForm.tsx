import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@shared/ui/Button';
import { useLogin } from '../model/useLogin'; // Import hook vừa viết

export function LoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  
  // Lấy hàm xử lý và trạng thái từ hook
  const { executeLogin, isLoading, error } = useLogin();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const response = await executeLogin({ email, password });
      alert(`Đăng nhập thành công với vai trò: ${response.user.role.toUpperCase()}`);
      
      // Chuyển hướng theo role
      if (response.user.role === 'teacher' || response.user.role === 'admin') {
        navigate('/teacher');
      } else {
        navigate('/');
      }
    } catch (err) {
      // Bỏ qua vì error đã được set ở useLogin
    }
  };

  return (
    <form onSubmit={handleSubmit} className="glass-card">
      <div className="text-center mb-6">
        <h2 className="login-title">Đăng Nhập CalmWay</h2>
      </div>

      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <div className="input-group">
        <label htmlFor="email">Email truy cập</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-glass"
          placeholder="Vd: hs@calm.vn (Gõ admin/teacher để đổi quyền)"
          required
        />
      </div>

      <div className="input-group">
        <label htmlFor="password">Mật khẩu</label>
        <input
          id="password"
          type="password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="input-glass"
          placeholder="Ít nhất 6 ký tự"
          required
        />
      </div>

      <Button 
        type="submit" 
        disabled={isLoading}
        className="btn-premium"
      >
        {isLoading ? 'Đang xác thực...' : 'Đăng nhập ngay'}
      </Button>

      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px', color: '#555' }}>
        Chưa có tài khoản? <Link to="/register" style={{ color: '#E100FF', fontWeight: 'bold' }}>Đăng ký ngay</Link>
      </p>
    </form>
  );
}