import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { Button } from '@shared/ui/Button';
import { useRegister } from '../model/useRegister';

export function RegisterForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullName, setFullName] = useState('');
  const [role, setRole] = useState<'student' | 'teacher'>('student');
  
  const { executeRegister, isLoading, error, successMessage } = useRegister();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await executeRegister({ email, password, fullName, role });
      // Không navigate đi luôn, mà để hiển thị successMessage yêu cầu Check Email
    } catch (err) {
      // Đã xử lý error trong hook
    }
  };

  if (successMessage) {
    return (
      <div className="glass-card text-center">
        <h2 className="login-title" style={{ color: '#4caf50' }}>Thành công!</h2>
        <p style={{ marginBottom: '25px', lineHeight: '1.6', fontSize: '15px' }}>{successMessage}</p>
        <Button onClick={() => navigate('/login')} className="btn-premium">
          Quay lại Đăng nhập
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="glass-card">
      <div className="text-center mb-6">
        <h2 className="login-title">Đăng Ký Tài Khoản</h2>
      </div>

      {error && (
        <div className="error-banner">
          {error}
        </div>
      )}

      <div className="input-group">
        <label htmlFor="fullName">Họ và Tên</label>
        <input
          id="fullName"
          type="text"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          className="input-glass"
          placeholder="Vd: Nguyễn Văn A"
          required
        />
      </div>

      <div className="input-group">
        <label htmlFor="email">Email truy cập</label>
        <input
          id="email"
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="input-glass"
          placeholder="Vd: hs@calm.vn"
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

      <div className="input-group">
        <label>Vai trò tham gia</label>
        <div style={{ display: 'flex', gap: '20px', marginTop: '10px' }}>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal' }}>
            <input 
              type="radio" 
              name="role" 
              value="student" 
              checked={role === 'student'} 
              onChange={() => setRole('student')} 
            />
            Học sinh
          </label>
          <label style={{ display: 'flex', alignItems: 'center', gap: '8px', cursor: 'pointer', fontWeight: 'normal' }}>
            <input 
              type="radio" 
              name="role" 
              value="teacher" 
              checked={role === 'teacher'} 
              onChange={() => setRole('teacher')} 
            />
            Giáo viên
          </label>
        </div>
      </div>

      <Button 
        type="submit" 
        disabled={isLoading}
        className="btn-premium"
      >
        {isLoading ? 'Đang xử lý...' : 'Tạo tài khoản'}
      </Button>

      <p style={{ textAlign: 'center', marginTop: '20px', fontSize: '14px' }}>
        Đã có tài khoản? <Link to="/login" style={{ color: '#E100FF', fontWeight: 'bold' }}>Đăng nhập ngay</Link>
      </p>
    </form>
  );
}
