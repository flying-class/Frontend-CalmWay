import { useState } from 'react';
import { useNavigate } from 'react-router-dom';

export function TeacherKYCPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('auth_user') || '{}'));

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setTimeout(() => {
      // Cập nhật state & localStorage để giả lập chuyển sang trạng thái PENDING
      const updatedUser = { ...user, kyc_status: 'PENDING' };
      localStorage.setItem('auth_user', JSON.stringify(updatedUser));
      setUser(updatedUser);
      setLoading(false);
    }, 1500);
  };

  const handleLogout = () => {
    localStorage.removeItem('auth_user');
    localStorage.removeItem('auth_token');
    navigate('/login');
  };

  // --- TRẠNG THÁI 2: ĐANG CHỜ DUYỆT (PENDING) ---
  if (user.kyc_status === 'PENDING') {
    return (
      <div className="login-container">
        <div className="glass-card" style={{ textAlign: 'center', maxWidth: '500px' }}>
          <div style={{ fontSize: '64px', marginBottom: '20px' }}>⏳</div>
          <h2 className="login-title" style={{ color: '#b45309' }}>Hồ Sơ Đang Chờ Duyệt</h2>
          
          <p style={{ fontSize: '15px', color: '#4b5563', lineHeight: '1.6', marginBottom: '30px' }}>
            Hồ sơ dạy học của bạn đã được gửi thành công và đang được Ban Quản Trị CalmWay xem xét. <br/><br/>
            Quá trình này thường mất từ <strong>24h - 48h</strong>. Xin vui lòng kiên nhẫn chờ đợi!
          </p>

          <button 
            onClick={handleLogout} 
            className="btn-premium"
            style={{ background: '#f3f4f6', color: '#374151', border: '1px solid #d1d5db' }}
          >
            Đăng xuất để quay lại sau
          </button>
        </div>
      </div>
    );
  }

  // --- TRẠNG THÁI 1 & 3: MỚI HOẶC BỊ TỪ CHỐI (NEW / REJECTED) ---
  return (
    <div className="login-container">
      <div className="glass-card" style={{ maxWidth: '600px' }}>
        <h2 className="login-title">Cập Nhật Căn Cước Chuyên Môn</h2>
        
        {user.kyc_status === 'REJECTED' && (
          <div style={{ background: '#fee2e2', color: '#b91c1c', padding: '12px', borderRadius: '8px', marginBottom: '20px', fontSize: '14px', fontWeight: 500, textAlign: 'center' }}>
            ❌ Hồ sơ trước đó bị từ chối do hình ảnh bị mờ. Vui lòng chụp lại rõ nét hơn và nộp lại!
          </div>
        )}
        
        <p style={{ textAlign: 'center', marginBottom: '25px', color: '#555', fontSize: '15px' }}>
          Vui lòng cung cấp đầy đủ thông tin chuyên môn và giấy tờ tùy thân để ban quản trị duyệt quyền mở lớp.
        </p>

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label>Họ và tên đầy đủ</label>
            <input type="text" className="input-glass" required placeholder="Vd: Nguyễn Văn A" defaultValue={user.email} />
          </div>
          
          <div className="input-group">
            <label>Kinh nghiệm giảng dạy</label>
            <textarea className="input-glass" rows={3} required placeholder="Mô tả tóm tắt kinh nghiệm làm việc..."></textarea>
          </div>

          <div className="input-group">
            <label>Tải lên chứng minh nhân dân / CCCD (Mặt trước & Sau)</label>
            <input type="file" className="input-glass" accept="image/*" style={{ background: 'white' }} required />
          </div>

          <div className="input-group" style={{ marginBottom: '30px' }}>
            <label>Tải lên Bằng cấp / Chứng chỉ chuyên môn</label>
            <input type="file" className="input-glass" accept="image/*,.pdf" style={{ background: 'white' }} required />
          </div>

          <button type="submit" disabled={loading} className="btn-premium">
            {loading ? 'Đang gửi hồ sơ an toàn...' : 'Gửi Yêu Cầu Duyệt Hồ Sơ'}
          </button>
        </form>
      </div>
    </div>
  );
}
