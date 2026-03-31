import { useEffect, useState } from 'react';
import { toast } from 'react-hot-toast';
import { RotateCcw, AlertCircle, Calendar, Trash2 } from 'lucide-react';
import { fetchTrashedClassesApi, restoreClassApi } from '@features/teacher/classes/api';
import './TrashList.css';

export function TrashList() {
  const [trashedClasses, setTrashedClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [restoringId, setRestoringId] = useState<string | null>(null);

  const loadTrashedClasses = async () => {
    try {
      setLoading(true);
      const res = await fetchTrashedClassesApi();
      const extractedData = res?.data || [];
      console.log('Dữ liệu Thùng rác:', extractedData);
      setTrashedClasses(extractedData);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách thùng rác:', err);
      toast.error('Không thể tải danh sách lớp học đã xóa!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadTrashedClasses();
  }, []);

  const handleRestore = async (id: string, title: string) => {
    setRestoringId(id);
    const toastId = toast.loading(`Đang khôi phục lớp "${title}"...`);
    try {
      await restoreClassApi(id);
      toast.success(`Đã khôi phục lớp "${title}" thành công.`, { id: toastId });
      // Xoá thẻ khỏi màn hình ngay lập tức mà không cần gọi lại API reload
      setTrashedClasses((prev) => prev.filter((c) => (c.id || c._id) !== id));
    } catch (err: any) {
      toast.error(
        'Có lỗi xảy ra khi khôi phục lớp: ' +
          (err.response?.data?.message || err.message),
        { id: toastId }
      );
    } finally {
      setRestoringId(null);
    }
  };

  const calculateDaysLeft = (deletedAt?: string) => {
    if (!deletedAt) return 30; // Mặc định 30 nếu không có (trường hợp fallback)
    const deletedDate = new Date(deletedAt);
    const currentDate = new Date();
    // Số millisecond chênh lệch
    const diffTime = Math.abs(currentDate.getTime() - deletedDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    
    // Giới hạn dọn dẹp là 30 ngày
    const daysLeft = 30 - diffDays;
    return daysLeft > 0 ? daysLeft : 0;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return 'Không rõ';
    const date = new Date(dateString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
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
    );
  }

  if (trashedClasses.length === 0) {
    return (
      <div className="trash-empty-state">
        <Trash2 size={48} className="trash-empty-icon" />
        <h3>Thùng rác trống</h3>
        <p>Không có lớp học nào bị xóa. Các lớp học bị xóa mềm sẽ xuất hiện ở đây và tự động bị dọn dẹp vĩnh viễn sau 30 ngày.</p>
      </div>
    );
  }

  return (
    <div className="trash-list-container">
      <div className="trash-card-grid">
        {trashedClasses.map((cls) => {
          const classId = cls.id || cls._id;
          const isRestoring = restoringId === classId;
          const daysLeft = calculateDaysLeft(cls.deletedAt);
          
          return (
            <div key={classId || Math.random()} className="trash-card">
              <div className="trash-card-image-wrap">
                <img 
                  src={cls.coverImage || 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=500&q=80'} 
                  alt={cls.title} 
                  className="trash-card-image"
                  onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=500&q=80'; }}
                />
                <div className="trash-overlay">
                  <div className="trash-badge" title="Tự động dọn dẹp">
                    <AlertCircle size={14} />
                    Sẽ bị xóa vĩnh viễn sau {daysLeft} ngày
                  </div>
                </div>
              </div>
              
              <div className="trash-card-body">
                <h3 className="trash-card-title">{cls.title}</h3>
                <p className="trash-card-desc">
                  {cls.description || 'Chưa có mô tả cho khóa học này.'}
                </p>
                
                <div className="trash-card-meta">
                  <div className="trash-deleted-date">
                    <Calendar size={14} />
                    Đã xóa: {formatDate(cls.deletedAt)}
                  </div>
                  
                  <button 
                    onClick={() => handleRestore(classId, cls.title)}
                    className="btn-restore"
                    disabled={isRestoring}
                  >
                    {isRestoring ? (
                      <><div className="spinner-small" /> Đang khôi phục</>
                    ) : (
                      <><RotateCcw size={16} /> Khôi phục</>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
