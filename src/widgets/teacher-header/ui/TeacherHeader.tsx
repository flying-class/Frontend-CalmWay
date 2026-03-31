import { useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { axiosClient } from '@shared/api/axiosClient';
import './TeacherHeader.css';

export function TeacherHeader() {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<{ fullName?: string; avatar?: string; } | null>(null);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res: any = await axiosClient.get('/teachers/me/profile');
        const rawData = res?.data || res;
        const profileData = rawData?.profile || rawData;
        if (profileData) {
          setProfile(profileData);
        }
      } catch (error) {
        console.error('Lỗi khi fetch profile cho header:', error);
      }
    };
    fetchProfile();
  }, []);

  const getInitials = (name?: string) => {
    if (!name) return 'TE';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
    }
    return name.substring(0, 2).toUpperCase();
  };

  return (
    <>
      <div style={{ fontSize: '18px', fontWeight: 600, color: '#1f2937' }}>
        Xin chào, {profile?.fullName ? profile.fullName : 'Thầy/Cô'} 👋
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '24px' }}>
        <button style={{ 
          background: 'linear-gradient(135deg, #7F00FF 0%, #E100FF 100%)', 
          color: 'white', 
          border: 'none', 
          padding: '10px 20px', 
          borderRadius: '8px', 
          cursor: 'pointer', 
          fontWeight: 600,
          boxShadow: '0 4px 10px rgba(225, 0, 255, 0.2)',
          transition: 'all 0.3s ease'
        }}>
          🚀 Gói AI Pro
        </button>

        {/* Cụm chuông thông báo */}
        <div style={{ position: 'relative', cursor: 'pointer', fontSize: '22px' }}>
          🔔
          <span style={{ position: 'absolute', top: '-5px', right: '-5px', background: '#ef4444', color: 'white', fontSize: '11px', padding: '2px 6px', borderRadius: '50%', fontWeight: 'bold', border: '2px solid white' }}>3</span>
        </div>

        {/* Khung Avatar */}
        <div 
          onClick={() => navigate('/teacher/profile')} 
          className="header-avatar-container"
          title="Xem hồ sơ cá nhân"
        >
          {profile?.avatar ? (
             <img src={profile.avatar} alt="Avatar" className="header-avatar-circle" style={{ objectFit: 'cover', padding: 0 }} />
          ) : (
             <div className="header-avatar-circle">
               {getInitials(profile?.fullName)}
             </div>
          )}
          <span className="header-avatar-text">Giảng viên</span>
        </div>
      </div>
    </>
  );
}
