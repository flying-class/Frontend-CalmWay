import { Link, useLocation } from 'react-router-dom';

export function TeacherSidebar() {
  const location = useLocation();

  const menuItems = [
    { path: '/teacher', label: '📊 Trang Chủ' },
    { path: '/teacher/classes', label: '📚 Quản lý lớp học' },
    { path: '/teacher/students', label: '👨‍🎓 Quản lý học viên' },
    { path: '/teacher/quiz', label: '🤖 Ngân hàng câu hỏi (AI)' },
    { path: '/teacher/grading', label: '✍️ Chấm bài tự luận' },
    { path: '/teacher/finance', label: '💰 Quản lý tài chính' },
    { path: '/teacher/reviews', label: '⭐️ Đánh giá của học viên' },
  ];

  return (
    <div style={{ padding: '24px 0' }}>
      <div style={{ padding: '0 24px', marginBottom: '40px', fontWeight: 'bold', fontSize: '20px', color: '#7F00FF', display: 'flex', alignItems: 'center', gap: '8px' }}>
        <span>🎓</span> Calm Way
      </div>
      
      <nav style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        {menuItems.map((item) => {
          const isActive = location.pathname === item.path || (item.path !== '/teacher' && location.pathname.startsWith(item.path));
          return (
            <Link 
              key={item.path} 
              to={item.path}
              style={{
                textDecoration: 'none',
                padding: '14px 24px',
                color: isActive ? '#7F00FF' : '#4b5563',
                backgroundColor: isActive ? '#f3e8ff' : 'transparent',
                fontWeight: isActive ? 600 : 500,
                borderRight: isActive ? '4px solid #7F00FF' : '4px solid transparent',
                transition: 'all 0.2s ease',
                display: 'block',
                fontSize: '15px'
              }}
            >
              {item.label}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
