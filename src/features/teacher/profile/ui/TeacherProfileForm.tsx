import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { axiosClient } from '@shared/api/axiosClient';
import { Camera, Upload, Link as LinkIcon, Save, AlertCircle, X, FileText } from 'lucide-react';
import './TeacherProfileForm.css';

// DTO Requirements
export interface TeacherProfileDTO {
  fullName?: string;
  phone?: string;
  avatar?: string;
  bio?: string;
  identifyCardUrl?: string;
  degreeUrls?: string[];
  experienceYears?: number;
}

export const TeacherProfileForm: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // States quản lý file upload cục bộ
  const [avatarFile, setAvatarFile] = useState<File | null>(null);
  const [avatarPreview, setAvatarPreview] = useState<string | null>(null);

  const [idCardFile, setIdCardFile] = useState<File | null>(null);
  const [idCardPreview, setIdCardPreview] = useState<string | null>(null);

  const [degreeFiles, setDegreeFiles] = useState<File[]>([]);
  
  // Lưu toàn bộ data trả về từ API
  const [initialProfile, setInitialProfile] = useState<TeacherProfileDTO | null>(null);

  // Dành cho Preview: Có thể hiển thị URL bằng chữ (hoặc bỏ qua)
  const [initialDegreeUrls, setInitialDegreeUrls] = useState<string[]>([]);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TeacherProfileDTO>({
    defaultValues: {
      fullName: '',
      phone: '',
      avatar: '',
      bio: '',
      identifyCardUrl: '',
      degreeUrls: [],
      experienceYears: 0,
    },
  });

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        setLoading(true);
        // dùng axiosClient có sẵn interceptor thay vì axios tự chế
        const res: any = await axiosClient.get('/teachers/me/profile');
        
        // axiosClient đã unpack response.data, nên res lúc này là body của API
        // Body có thể là { status: 'success', data: { profile: {...} } } hoặc { data: {...} } hoặc { profile: {...} }
        const rawData = res?.data || res;
        const profileData = rawData?.profile || rawData;

        console.log("Profile Data fetched:", profileData);

        if (profileData) {
          setInitialProfile(profileData);
          reset({
            fullName: profileData.fullName || '',
            phone: profileData.phone || '',
            bio: profileData.bio || '',
            experienceYears: profileData.experienceYears || 0,
            avatar: profileData.avatar || '',
            identifyCardUrl: profileData.identifyCardUrl || '',
            degreeUrls: profileData.degreeUrls || []
          });

          if (profileData.degreeUrls?.length) {
            setInitialDegreeUrls(profileData.degreeUrls);
          }
        }
      } catch (error: any) {
        console.error('Lỗi khi lấy thông tin profile:', error);
        setFeedback({
          type: 'error',
          message: error.response?.data?.message || 'Không thể tải thông tin cá nhân.',
        });
      } finally {
        setLoading(false);
      }
    };

    fetchProfile();
  }, [reset]);

  // Clean up Object URLs to prevent memory leak
  useEffect(() => {
    return () => {
      if (avatarPreview?.startsWith('blob:')) URL.revokeObjectURL(avatarPreview);
      if (idCardPreview?.startsWith('blob:')) URL.revokeObjectURL(idCardPreview);
    };
  }, [avatarPreview, idCardPreview]);

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAvatarFile(file);
      setAvatarPreview(URL.createObjectURL(file));
    }
  };

  const handleIdCardChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setIdCardFile(file);
      setIdCardPreview(URL.createObjectURL(file));
    }
  };

  const handleDegreesChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (degreeFiles.length + files.length > 5) {
       toast?.error ? toast.error('Tối đa 5 chứng chỉ!') : alert('Tối đa 5 chứng chỉ!');
       return;
    }
    setDegreeFiles((prev) => [...prev, ...files]);
  };

  const removeDegreeFile = (index: number) => {
    setDegreeFiles((prev) => prev.filter((_, i) => i !== index));
  };

  const onSubmit = async (data: TeacherProfileDTO) => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const formData = new FormData();
      if (data.fullName) formData.append('fullName', data.fullName);
      if (data.phone) formData.append('phone', data.phone);
      if (data.bio) formData.append('bio', data.bio);
      formData.append('experienceYears', String(Number(data.experienceYears)));

      if (avatarFile) formData.append('avatar', avatarFile);
      if (idCardFile) formData.append('identifyCardUrl', idCardFile);
      
      degreeFiles.forEach((file) => {
        formData.append('degrees', file);
      });

      await axiosClient.put('/teachers/me/profile', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      
      setFeedback({
        type: 'success',
        message: 'Cập nhật hồ sơ thành công!',
      });
    } catch (error: any) {
      console.error('Lỗi khi cập nhật profile:', error);
      setFeedback({
        type: 'error',
        message: error.response?.data?.message || 'Đã có lỗi xảy ra khi lưu thông tin.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="loading-container">
        <div className="spinner"></div>
        <span style={{ color: '#6b7280', fontSize: '15px' }}>Đang tải dữ liệu hồ sơ...</span>
      </div>
    );
  }

  return (
    <div className="profile-form-container">
      <div className="profile-form-header">
        <h2>Hồ sơ Giảng viên</h2>
        <p>Cập nhật thông tin cá nhân và kinh nghiệm giảng dạy của bạn.</p>
      </div>

      {/* Cửa sổ Modal hiển thị khi Cập nhật thành công */}
      {feedback && feedback.type === 'success' && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 9999, backdropFilter: 'blur(4px)' }}>
          <div style={{ background: 'white', padding: '32px', borderRadius: '20px', boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.25)', maxWidth: '400px', width: '90%', textAlign: 'center', position: 'relative', animation: 'fadeInUp 0.3s ease-out' }}>
            <button 
              type="button"
              onClick={() => setFeedback(null)}
              style={{ position: 'absolute', top: '16px', right: '16px', background: '#f3f4f6', border: 'none', cursor: 'pointer', color: '#6b7280', padding: '8px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s' }}
              onMouseOver={(e) => e.currentTarget.style.background = '#e5e7eb'}
              onMouseOut={(e) => e.currentTarget.style.background = '#f3f4f6'}
            >
              <X size={20} />
            </button>

            <div style={{ width: '72px', height: '72px', background: '#dcfce7', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 20px', boxShadow: '0 0 0 10px #f0fdf4' }}>
              <span style={{ fontSize: '36px' }}>🎉</span>
            </div>
            
            <h3 style={{ fontSize: '24px', fontWeight: 'bold', color: '#166534', marginBottom: '8px' }}>Tuyệt vời!</h3>
            <p style={{ color: '#4b5563', marginBottom: '24px', fontSize: '15px', lineHeight: '1.5' }}>
              {feedback.message} <br/> Dữ liệu đã được lưu an toàn vào hệ thống.
            </p>
            
            <button 
              type="button"
              onClick={() => setFeedback(null)}
              style={{ width: '100%', background: 'linear-gradient(135deg, #10b981 0%, #059669 100%)', color: 'white', border: 'none', padding: '14px', borderRadius: '10px', fontWeight: 600, cursor: 'pointer', fontSize: '16px', boxShadow: '0 4px 6px -1px rgba(16, 185, 129, 0.2)' }}
            >
              Hoàn tất
            </button>
          </div>
        </div>
      )}

      <form onSubmit={handleSubmit(onSubmit)} className="profile-form-body">
        
        {/* Thông báo lỗi vẫn giữ dạng inline để sửa form cho tiện */}
        {feedback && feedback.type === 'error' && (
          <div className={`feedback-alert ${feedback.type}`} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <AlertCircle size={20} />
            <span style={{ flex: 1 }}>{feedback.message}</span>
            <button type="button" onClick={() => setFeedback(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'inherit', padding: '4px' }}>
               <X size={18} />
            </button>
          </div>
        )}

        <div>
          <h3 className="section-title">Thông tin cơ bản</h3>
          <div className="form-grid">
            <div className="form-group">
              <label className="form-label">Họ và Tên hiển thị</label>
              <input
                type="text"
                {...register('fullName', { required: true })}
                className="form-input"
                placeholder="Ví dụ: Thầy/Cô Nguyễn Văn A"
              />
              {errors.fullName && <span className="error-text">Vui lòng nhập họ tên</span>}
            </div>
            
            <div className="form-group">
              <label className="form-label">Số điện thoại liên hệ</label>
              <input
                type="tel"
                {...register('phone')}
                className="form-input"
                placeholder="Ví dụ: 0912345678"
              />
            </div>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Giới thiệu bản thân (Bio)</label>
          <textarea
            {...register('bio')}
            className="form-input"
            placeholder="Chia sẻ ngắn gọn về bản thân, chuyên môn và thông điệp giảng dạy..."
          />
        </div>

        <div>
          <h3 className="section-title">Kinh nghiệm & Học vấn</h3>
          <div className="form-grid" style={{ gridTemplateColumns: 'minmax(0, 300px)' }}>
            <div className="form-group">
              <label className="form-label">Số năm kinh nghiệm</label>
              <input
                type="number"
                min="0"
                {...register('experienceYears', { min: 0 })}
                className="form-input"
                placeholder="Ví dụ: 5"
              />
            </div>
          </div>
        </div>

        <div>
           <h3 className="section-title">Tài liệu đính kèm (Upload File)</h3>
           <div className="form-grid">
              <div className="form-group">
                <label className="form-label"><Camera size={18} /> Ảnh đại diện (Avatar)</label>
                <div 
                  className="upload-area" 
                  style={{ border: '2px dashed #d1d5db', borderRadius: '12px', padding: '16px', textAlign: 'center', cursor: 'pointer', background: '#f9fafb' }}
                  onClick={() => document.getElementById('avatar-upload')?.click()}
                >
                  <input type="file" id="avatar-upload" hidden accept="image/*" onChange={handleAvatarChange} />
                  {/* Ưu tiên 1: File mới, Ưu tiên 2: Ảnh DB, Ưu tiên 3: Placeholder */}
                  {avatarPreview ? (
                    <img src={avatarPreview} alt="New Avatar Preview" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : initialProfile?.avatar ? (
                    <img src={initialProfile.avatar} alt="Current Avatar" style={{ width: '80px', height: '80px', borderRadius: '50%', objectFit: 'cover' }} />
                  ) : (
                    <div style={{ color: '#6b7280', fontSize: '14px' }}>Nhấp để chọn ảnh</div>
                  )}
                </div>
              </div>

              <div className="form-group">
                <label className="form-label"><Upload size={18} /> Ảnh/PDF CCCD hoặc Hộ chiếu</label>
                <div 
                  className="upload-area" 
                  style={{ border: '2px dashed #d1d5db', borderRadius: '12px', padding: '16px', textAlign: 'center', cursor: 'pointer', background: '#f9fafb' }}
                  onClick={() => document.getElementById('idcard-upload')?.click()}
                >
                  <input type="file" id="idcard-upload" hidden accept="image/*,application/pdf" onChange={handleIdCardChange} />
                  
                  {idCardPreview ? (
                     // Preview file mới chọn
                     idCardPreview.endsWith('.pdf') ? (
                       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '80px', color: '#4f46e5' }}>
                         <FileText size={24}/> Đã tải lên file PDF mới
                       </div>
                     ) : (
                       <img src={idCardPreview} alt="New CCCD Preview" style={{ width: '100%', height: '80px', borderRadius: '8px', objectFit: 'cover' }} />
                     )
                  ) : initialProfile?.identifyCardUrl ? (
                     // Preview link cũ từ DB
                     String(initialProfile.identifyCardUrl).toLowerCase().includes('.pdf') ? (
                       <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', height: '80px', color: '#4f46e5' }}>
                         <FileText size={24}/> Đã có file PDF trên hệ thống
                       </div>
                     ) : (
                       <img src={initialProfile.identifyCardUrl} alt="Current CCCD" style={{ width: '100%', height: '80px', borderRadius: '8px', objectFit: 'cover' }} />
                     )
                  ) : (
                     <div style={{ color: '#6b7280', fontSize: '14px' }}>Nhấp để tải lên CCCD</div>
                  )}
                </div>
              </div>
           </div>
        </div>

        <div className="form-group">
            <label className="form-label"><LinkIcon size={18} /> Bằng cấp / Chứng chỉ nghiệp vụ (Tối đa 5 file)</label>
            <div 
              className="upload-area" 
              style={{ border: '2px dashed #d1d5db', borderRadius: '12px', padding: '24px', textAlign: 'center', cursor: 'pointer', background: '#f9fafb' }}
              onClick={() => document.getElementById('degrees-upload')?.click()}
            >
              <input type="file" id="degrees-upload" hidden multiple accept="image/*,application/pdf" onChange={handleDegreesChange} />
              <Upload size={24} color="#9ca3af" style={{ margin: '0 auto 8px' }}/>
              <div style={{ color: '#4b5563', fontSize: '14px', fontWeight: 500 }}>Nhấp vào đây để tải lên nhiều chứng chỉ</div>
              <div style={{ color: '#6b7280', fontSize: '12px' }}>Hỗ trợ JPG, PNG, PDF</div>
            </div>

            {/* Hiển thị danh sách file đang chọn */}
            {degreeFiles.length > 0 && (
              <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                <div style={{ fontSize: '14px', fontWeight: 600, color: '#374151' }}>Các file vừa chọn chờ tải lên:</div>
                {degreeFiles.map((f, i) => (
                  <div key={i} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '12px', background: '#f3f4f6', borderRadius: '8px' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '8px', overflow: 'hidden' }}>
                       <FileText size={18} color="#6b7280" />
                       <span style={{ fontSize: '14px', color: '#374151', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', maxWidth: '300px' }}>{f.name}</span>
                       <span style={{ fontSize: '12px', color: '#9ca3af' }}>({(f.size / 1024).toFixed(1)} KB)</span>
                    </div>
                    <button type="button" onClick={() => removeDegreeFile(i)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', padding: '4px' }}>
                       <X size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            {/* Hiển thị link chứng chỉ cũ (nếu có) */}
            {initialDegreeUrls.length > 0 && degreeFiles.length === 0 && (
               <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                 <div style={{ fontSize: '13px', color: '#6b7280' }}>
                   Tài khoản của bạn đã được lưu <strong>{initialDegreeUrls.length}</strong> chứng chỉ trước đó:
                 </div>
                 {initialDegreeUrls.map((url, i) => {
                   const fileName = url.split('/').pop() || `Chứng chỉ ${i + 1}`;
                   return (
                     <div key={i} style={{ display: 'flex', alignItems: 'center', gap: '8px', padding: '12px', background: '#e0e7ff', borderRadius: '8px' }}>
                       <LinkIcon size={18} color="#4f46e5" />
                       <a href={url} target="_blank" rel="noreferrer" style={{ fontSize: '14px', color: '#4f46e5', textDecoration: 'none', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                         {fileName}
                       </a>
                     </div>
                   );
                 })}
                 <div style={{ fontSize: '12px', color: '#ef4444', fontStyle: 'italic', marginTop: '4px' }}>
                   * Lưu ý: Nếu bạn chọn tải lên file mới, toàn bộ chứng chỉ cũ sẽ bị ghi đè!
                 </div>
               </div>
            )}
        </div>

        <div className="form-actions">
          <button type="submit" disabled={submitting} className="submit-btn" style={{ padding: '16px 32px' }}>
            {submitting ? (
              <>
                <div style={{ width: '20px', height: '20px', border: '3px solid rgba(255,255,255,0.3)', borderTopColor: 'white', borderRadius: '50%', animation: 'spin 1s linear infinite' }} />
                Đang xử lý...
              </>
            ) : (
              <>
                <Save size={20} />
                Lưu Thay Đổi
              </>
            )}
          </button>
        </div>

      </form>
    </div>
  );
};
