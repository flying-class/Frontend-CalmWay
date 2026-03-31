import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'react-hot-toast';
import { Plus, Edit2, Trash2, Users, AlertTriangle, BookX, Trash } from 'lucide-react';
import { fetchClassesApi, deleteClassApi } from '@features/teacher/classes/api';
import { ClassFormModal } from '@features/teacher/classes/ui/ClassFormModal';
import { TrashList } from './TrashList';
import './TeacherClassesPage.css';

export function TeacherClassesPage() {
  const navigate = useNavigate();
  const [classes, setClasses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'active' | 'trash'>('active');
  
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [editingClass, setEditingClass] = useState<any>(null);

  // Xử lý Delete Modal Custom
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [deletingClass, setDeletingClass] = useState<{ id: string, title: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const loadClasses = async () => {
    try {
      setLoading(true);
      const res = await fetchClassesApi();
      
      // Theo đúng cấu trúc Backend của User: { "status": "success", "data": [ ... ] }
      // Vì Axios Interceptor đã unpack 1 tầng, res chính là cái json kia 
      // => mảng nằm ở res.data
      const extractedData = res?.data || [];
      
      console.log('Dữ liệu GET classes:', extractedData);

      // Lấy danh sách lớp và loại bỏ các lớp đã bị xóa mềm (PENDING_DELETE / DELETED) nếu API vẫn trả về
      const activeClasses = extractedData.filter((c: any) => c.status !== 'PENDING_DELETE' && c.status !== 'DELETED');
      setClasses(activeClasses);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách lớp:', err);
      toast.error('Không thể tải danh sách lớp học!');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadClasses();
  }, []);

  const handleCreateNew = () => {
    setEditingClass(null);
    setIsFormOpen(true);
  };

  const handleEdit = (cls: any) => {
    setEditingClass(cls);
    setIsFormOpen(true);
  };

  const openDeleteConfirm = (id: string, title: string) => {
    setDeletingClass({ id, title });
    setIsDeleteOpen(true);
  };

  const executeDelete = async () => {
    if (!deletingClass) return;
    setIsDeleting(true);
    const toastId = toast.loading('Đang xoá lớp học...');
    try {
      await deleteClassApi(deletingClass.id);
      toast.success(`Đã xoá lớp "${deletingClass.title}"`, { id: toastId });
      loadClasses();
    } catch (err: any) {
      toast.error('Có lỗi xảy ra khi xoá lớp: ' + (err.response?.data?.message || err.message), { id: toastId });
    } finally {
      setIsDeleting(false);
      setIsDeleteOpen(false);
      setDeletingClass(null);
    }
  };

  return (
    <div className="classes-page-container">
      <div className="classes-page-header">
        <div>
          <h2>Quản Lý Lớp Học</h2>
          <p>Thu hút học viên, quản lý giáo trình và doanh thu từ các lớp học của bạn.</p>
        </div>
        <button className="btn-create-class" onClick={handleCreateNew}>
          <Plus size={20} /> Khởi Tạo Lớp Mới
        </button>
      </div>

      <div className="classes-tabs">
        <button 
          className={`tab-btn ${activeTab === 'active' ? 'active' : ''}`}
          onClick={() => setActiveTab('active')}
        >
          Lớp học của tôi
        </button>
        <button 
          className={`tab-btn ${activeTab === 'trash' ? 'active' : ''}`}
          onClick={() => setActiveTab('trash')}
        >
          <Trash size={16} /> Thùng rác 🗑️
        </button>
      </div>

      {activeTab === 'trash' ? (
        <TrashList />
      ) : loading ? (
        <div className="skeleton-grid">
          {[1, 2, 3, 4].map(idx => (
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
        <div className="empty-state">
          <BookX className="empty-state-icon" />
          <h3>Chưa có lớp học nào hiện hành</h3>
          <p>Hệ thống ghi nhận bạn chưa sở hữu khóa học nào. Hãy khởi tạo lớp mới để bắt đầu thu hút học viên!</p>
        </div>
      ) : (
        <div className="classes-grid">
          {classes.map((cls) => {
            const classId = cls?.id || cls?._id || String(Math.random());
            const coverSrc = cls?.coverImage || 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=500&q=80';
            const classType = cls?.type ?? 'PUBLIC';
            const classPrice = Number(cls?.price ?? 0);
            const classTitle = cls?.title ?? 'Lớp học chưa có tên';
            const classDesc = cls?.description || 'Chưa có mô tả cho khóa học này.';

            return (
              <div 
                key={classId} 
                className="class-card"
                onClick={() => navigate(`/teacher/classes/${classId}/detail`)}
                style={{ cursor: 'pointer' }}
              >
                <img 
                  src={coverSrc} 
                  alt={classTitle} 
                  className="class-card-image"
                  onError={(e) => { e.currentTarget.src = 'https://images.unsplash.com/photo-1546410531-bb4caa6b424d?w=500&q=80'; }}
                />
                <div className="class-card-body">
                  <h3 className="class-card-title">{classTitle}</h3>
                  <p className="class-card-desc">{classDesc}</p>
                  
                  <div className="class-card-meta">
                    <div className="meta-item">
                      <span className="meta-label">Trạng thái</span>
                      <span className={`meta-value ${classType === 'PRIVATE' ? 'private' : 'public'}`}>
                        {classType === 'PRIVATE' ? '🔒 Nhóm Kín' : '🌍 Công khai'}
                      </span>
                    </div>
                    <div className="meta-item" style={{ alignItems: 'flex-end' }}>
                      <span className="meta-label">Mức phí</span>
                      <span className="meta-value price">{classPrice.toLocaleString('vi-VN')}đ</span>
                    </div>
                  </div>

                  <div className="class-card-actions">
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        navigate(`/teacher/classes/${classId}/detail?tab=members`);
                      }} 
                      className="btn-manage" 
                      title="Quản lý thành viên"
                    >
                      <Users size={16} /> Danh sách
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        handleEdit(cls);
                      }} 
                      className="btn-icon" 
                      title="Chỉnh sửa thông tin"
                    >
                      <Edit2 size={16} />
                    </button>
                    <button 
                      onClick={(e) => {
                        e.stopPropagation();
                        openDeleteConfirm(classId, classTitle);
                      }} 
                      className="btn-icon delete" 
                      title="Xóa khóa học"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Tích hợp Form Editor Modal */}
      <ClassFormModal 
        isOpen={isFormOpen} 
        onClose={() => setIsFormOpen(false)} 
        onSuccess={loadClasses} 
        initialData={editingClass}
      />

      {/* Custom Delete Confirmation Modal */}
      {isDeleteOpen && deletingClass && (
        <div className="modal-overlay" onClick={() => !isDeleting && setIsDeleteOpen(false)}>
          <div className="modal-content" style={{ maxWidth: '400px', padding: '32px' }} onClick={e => e.stopPropagation()}>
             <div className="delete-modal-icon">
                <AlertTriangle size={24} />
             </div>
             <h3 className="delete-modal-title">Xác nhận xóa</h3>
             <p className="delete-modal-text">
               Bạn có chắc chắn muốn đưa lớp học này vào thùng rác không?
             </p>
             <div style={{ display: 'flex', gap: '12px', justifyContent: 'center' }}>
                <button type="button" className="btn-cancel" onClick={() => setIsDeleteOpen(false)} disabled={isDeleting}>
                  Hủy
                </button>
                <button type="button" className="btn-delete-confirm" onClick={executeDelete} disabled={isDeleting}>
                  {isDeleting ? <><div className="spinner-small" /> Đang xóa...</> : <><Trash2 size={16} /> Đồng ý xóa</>}
                </button>
             </div>
          </div>
        </div>
      )}

    </div>
  );
}
