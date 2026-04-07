import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchDashboardStatsApi, type DashboardStats } from '@features/teacher/dashboard/api';
import { fetchClassesApi } from '@features/teacher/classes/api';
import { getClassMembersApi } from '@features/teacher/members/api';
import toast from 'react-hot-toast';
import './TeacherDashboardPage.css';

export function TeacherDashboardPage() {
  const navigate = useNavigate();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDashboardData = async () => {
      try {
        setLoading(true);
        // Chạy song song 2 API: Thống kê & Danh sách Lớp
        const [statsRes, classesRes] = await Promise.all([
          fetchDashboardStatsApi(),
          fetchClassesApi()
        ]);

        // Trích xuất thống kê
        const statsData = (statsRes as any)?.data?.data || (statsRes as any)?.data || statsRes;
        
        // Trích xuất danh sách lớp
        const classesData = (classesRes as any)?.data || [];
        
        // Sắp xếp "Lớp học nổi bật" (Top 10 nhiều học sinh nhất)
        const sortedClasses = [...classesData]
          .sort((a, b) => {
            const countA = a.enrollmentCount ?? a.currentStudents ?? a._count?.enrollments ?? a.enrollments?.length ?? 0;
            const countB = b.enrollmentCount ?? b.currentStudents ?? b._count?.enrollments ?? b.enrollments?.length ?? 0;
            return countB - countA;
          })
          .slice(0, 10);

        setStats(statsData);
        
        // Ban đầu set danh sách đã sắp xếp (có thể là 0 nếu backend không trả về count)
        setClasses(sortedClasses);

        // FEATURE: Hydrate sỉ số thực tế bằng cách gọi API lấy thành viên cho từng lớp trong Top 10
        // Việc này đảm bảo sỉ số luôn đúng ngay cả khi API /classes không trả về count
        try {
          const hydratedClasses = await Promise.all(sortedClasses.map(async (cls) => {
            try {
              const classId = cls.id || cls._id;
              if (!classId) return cls;
              
              const membersRes = await getClassMembersApi(classId);
              const membersData = (membersRes as any)?.data || membersRes;
              // Xử lý các cấu trúc dữ liệu trả về khác nhau từ Backend
              const membersArray = Array.isArray(membersData) 
                ? membersData 
                : (membersData as any)?.data || [];
              
              return { ...cls, realStudentCount: membersArray.length };
            } catch (err) {
              console.error(`Lỗi hydrate sỉ số cho lớp:`, err);
              return cls;
            }
          }));
          setClasses([...hydratedClasses]);
        } catch (hErr) {
          console.error('Lỗi trong quá trình lấy sỉ số chi tiết:', hErr);
        }

      } catch (err: any) {
        console.error('Lỗi khi tải Dashboard:', err);
        toast.error('Không thể tải dữ liệu Thống kê. Vui lòng thử lại!');
      } finally {
        setLoading(false);
      }
    };

    loadDashboardData();
  }, []);

  // Format tiền tệ VNĐ
  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val || 0) + 'đ';
  };

  // Nút hành động
  const handleManageMembers = (classId: string) => {
    navigate(`/teacher/classes/${classId}/members`);
  };

  const handleEnterClass = (classId: string) => {
    navigate(`/teacher/classes/${classId}/detail`);
  };

  const getImageUrl = (url?: string) => {
    if (!url) return 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=500&q=80';
    if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
    return url;
  };

  return (
    <div className="dashboard-container">
      {/* Khu vực Thống kê chung */}
      <section>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', marginBottom: '24px' }}>
           <div>
             <h2 style={{ fontSize: '24px', fontWeight: 700, color: '#111827', margin: '0 0 4px 0' }}>Tổng quan Hoạt động</h2>
             <p style={{ color: '#6b7280', margin: 0, fontSize: '14px' }}>Theo dõi doanh thu và sỉ số lớp học theo thời gian thực.</p>
           </div>
        </div>

        {loading ? (
          <div className="stats-grid">
             {/* Render Skeleton Stats */}
             {[1, 2, 3, 4].map((i) => (
                <div key={i} className="stat-card" style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
                   <div style={{ width: '48px', height: '48px', borderRadius: '50%', backgroundColor: '#e5e7eb', animation: 'pulse 1.5s infinite' }}></div>
                   <div style={{ flex: 1 }}>
                     <div style={{ height: '14px', width: '60%', backgroundColor: '#e5e7eb', marginBottom: '8px', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                     <div style={{ height: '20px', width: '40%', backgroundColor: '#e5e7eb', borderRadius: '4px', animation: 'pulse 1.5s infinite' }}></div>
                   </div>
                </div>
             ))}
          </div>
        ) : stats ? (
          <div className="stats-grid">
            <div className="stat-card" onClick={() => navigate('/teacher/students')} style={{ cursor: 'pointer' }}>
              <div className="stat-icon" style={{ backgroundColor: '#e0e7ff', color: '#4338ca' }}>👨‍🎓</div>
              <div className="stat-info">
                <h3>Tổng số học viên</h3>
                <p>{stats.totalStudents || 0}</p>
              </div>
            </div>
            
            <div className="stat-card" onClick={() => navigate('/teacher/finance')} style={{ cursor: 'pointer' }}>
              <div className="stat-icon" style={{ backgroundColor: '#dcfce7', color: '#15803d' }}>💰</div>
              <div className="stat-info">
                <h3>Doanh thu tháng này</h3>
                <p>{formatCurrency(stats.totalRevenue)}</p>
              </div>
            </div>

            <div className="stat-card" onClick={() => navigate('/teacher/classes')} style={{ cursor: 'pointer' }}>
              <div className="stat-icon" style={{ backgroundColor: '#fef3c7', color: '#b45309' }}>📚</div>
              <div className="stat-info">
                <h3>Tổng số Lớp học</h3>
                <p>{stats.totalClasses || 0}</p>
              </div>
            </div>
            
            {/* Card 4: Đánh giá trung bình */}
            <div className="stat-card" onClick={() => navigate('/teacher/reviews')} style={{ cursor: 'pointer' }}>
              <div className="stat-icon" style={{ backgroundColor: '#fee2e2', color: '#b91c1c' }}>⭐</div>
              <div className="stat-info">
                <h3>Đánh giá trung bình</h3>
                <p>{(stats.averageRating !== null && stats.averageRating !== undefined) ? `${Number(stats.averageRating).toFixed(1)}/5.0` : '5.0/5.0'}</p>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ padding: '24px', backgroundColor: '#fff', borderRadius: '12px', textAlign: 'center' }}>
            Không có dữ liệu thống kê.
          </div>
        )}
      </section>

      {/* Khu vực Danh sách lớp học */}
      <section className="classes-section">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
          <h2 style={{ margin: 0 }}>Lớp học nổi bật của bạn</h2>
          <button 
             onClick={() => navigate('/teacher/classes')} 
             style={{ background: '#7F00FF', color: 'white', border: 'none', padding: '10px 20px', borderRadius: '8px', cursor: 'pointer', fontWeight: 600 }}
          >
             Quản Lý Tất Cả
          </button>
        </div>
        
        {loading ? (
          <div className="skeleton-grid">
            {[1, 2, 3].map(idx => (
              <div key={idx} className="skeleton-card">
                <div className="skeleton-image"></div>
                <div className="skeleton-body">
                  <div className="skeleton-line" style={{ width: '80%' }}></div>
                  <div className="skeleton-line short"></div>
                  <div className="skeleton-line" style={{ marginTop: 'auto' }}></div>
                </div>
              </div>
            ))}
          </div>
        ) : classes.length === 0 ? (
          <div style={{ padding: '40px', textAlign: 'center', backgroundColor: '#fff', borderRadius: '16px' }}>
            <h3 style={{ color: '#4b5563', marginBottom: '8px' }}>Bạn chưa có lớp học nào. Hãy tạo lớp mới!</h3>
          </div>
        ) : (
          <div className="classes-grid">
            {classes.map((cls) => (
              <div key={cls.id || cls._id} className="class-card">
                <img 
                  src={getImageUrl(cls.coverImage)} 
                  alt={cls.title} 
                  className="class-cover" 
                  onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1633356122544-f134324a6cee?w=500&q=80'; }}
                />
                <div className="class-body">
                  <h3 className="class-title">{cls.title}</h3>
                  <div className="class-meta">
                    <span>👥 {cls.realStudentCount ?? (cls.enrollmentCount ?? cls.currentStudents ?? cls._count?.enrollments ?? cls.enrollments?.length ?? 0)} học viên</span>
                    <span style={{ color: '#7F00FF', fontWeight: 600 }}>
                      {!cls.price || cls.price === 0 ? 'Miễn phí' : formatCurrency(cls.price)}
                    </span>
                  </div>
                  <div className="class-actions">
                    <button onClick={() => handleManageMembers(cls.id || cls._id)} className="btn-manage">⚙️ Quản lý</button>
                    <button onClick={() => handleEnterClass(cls.id || cls._id)} className="btn-enter">Vào Lớp ➡️</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
