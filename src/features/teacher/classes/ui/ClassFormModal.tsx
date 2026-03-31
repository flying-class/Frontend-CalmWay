import { useEffect, useState, useRef } from 'react';
import { useForm } from 'react-hook-form';
import { toast } from 'react-hot-toast';
import { X, Image as ImageIcon } from 'lucide-react';
import { createClassApi, updateClassApi } from '../api';
import './ClassFormModal.css';

interface ClassFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  initialData?: any;
}

export interface ClassFormData {
  title: string;
  description: string;
  price: number;
  type: 'PUBLIC' | 'PRIVATE';
}

export function ClassFormModal({ isOpen, onClose, onSuccess, initialData }: ClassFormModalProps) {
  // CRITICAL: ALL HOOKS MUST BE DECLARED AT THE TOP LEVEL
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm<ClassFormData>({
    defaultValues: {
      title: '',
      description: '',
      price: undefined, // Bỏ số 0 mặc định để placeholder hiện lên
      type: 'PUBLIC',
    }
  });

  // Effect to reset form when modal opens/closes or initialData changes
  useEffect(() => {
    if (isOpen) {
      if (initialData) {
        reset({
          title: initialData.title || '',
          description: initialData.description || '',
          price: initialData.price || 0,
          type: initialData.type || 'PUBLIC',
        });
        setPreviewUrl(initialData.coverImage || null);
        setCoverFile(null);
      } else {
        reset({
          title: '',
          description: '',
          price: 0,
          type: 'PUBLIC',
        });
        setPreviewUrl(null);
        setCoverFile(null);
      }
    }
  }, [isOpen, initialData, reset]);

  // Clean up object URL when component unmounts or previewUrl changes
  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  // If the browser subagent reported a crash, it's likely because of "if (!isOpen) return null;"
  // being before some hooks. Let's place it AFTER ALL hooks.
  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const allowedMimes = ['image/png', 'image/jpeg', 'image/jpg', 'image/gif', 'image/webp'];
      if (!allowedMimes.includes(file.type)) {
        toast.error('Chỉ chấp nhận các định dạng ảnh: PNG, JPG, JPEG, GIF, WEBP.');
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        toast.error('Dung lượng ảnh tối đa là 20MB.');
        return;
      }
      setCoverFile(file);
      const url = URL.createObjectURL(file);
      setPreviewUrl(url);
    }
  };

  const onSubmitForm = async (data: ClassFormData) => {
    // Nếu là tạo mới, bắt buộc phải có ảnh bìa
    if (!initialData && !coverFile) {
      toast.error('Vui lòng chọn ảnh bìa cho lớp học mới!');
      return;
    }

    setIsSubmitting(true);
    const toastId = toast.loading(initialData ? 'Đang cập nhật...' : 'Đang tạo lớp học...');

    try {
      const formData = new FormData();
      formData.append('title', data.title);
      formData.append('price', String(data.price));
      formData.append('description', data.description || '');
      formData.append('type', data.type);

      if (coverFile) {
        formData.append('coverImage', coverFile);
      }

      if (initialData?.id || initialData?._id) {
        const id = initialData.id || initialData._id;
        await updateClassApi(id, formData);
        toast.success('Cập nhật lớp học thành công!', { id: toastId });
      } else {
        await createClassApi(formData);
        toast.success('Tạo lớp học mới thành công!', { id: toastId });
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      const msg = err.response?.data?.message || err.message || 'Có lỗi xảy ra!';
      toast.error('Lỗi: ' + msg, { id: toastId });
      console.error('Submit Error:', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Helper function để xử lý click vào overlay (tránh đóng modal khi đang submit)
  const handleOverlayClick = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <div className="modal-overlay" onClick={handleOverlayClick}>
      <div className="modal-content" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h2>{initialData ? 'Sửa Lớp Học' : 'Khởi Tạo Lớp Mới'}</h2>
          <button type="button" onClick={onClose} className="modal-close-btn">
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmitForm)}>
          <div className="modal-body">
            <div className="form-field">
              <label>Tên lớp học <span className="required">*</span></label>
              <input
                type="text"
                className={`input-base ${errors.title ? 'error' : ''}`}
                placeholder="Nhập tên lớp học của bạn..."
                {...register('title', { required: 'Tên lớp học không được để trống' })}
              />
              {errors.title && <span className="error-text">{errors.title.message}</span>}
            </div>

            <div className="form-field">
              <label>Mô tả lớp học</label>
              <textarea
                className="input-base"
                rows={3}
                placeholder="Thông tin chi tiết về nội dung lớp học..."
                {...register('description')}
              />
            </div>

            <div className="form-row">
              <div className="form-field half">
                <label>Giá tiền (VNĐ) <span className="required">*</span></label>
                <input
                  type="number"
                  className={`input-base ${errors.price ? 'error' : ''}`}
                  placeholder="Ví dụ: 500000"
                  step={1000}
                  {...register('price', { 
                    required: 'Vui lòng nhập giá tiền',
                    min: { value: 0, message: 'Giá tiền không được nhỏ hơn 0' },
                    valueAsNumber: true
                  })}
                />
                {errors.price && <span className="error-text">{errors.price.message}</span>}
              </div>

              <div className="form-field half">
                <label>Loại lớp học</label>
                <select className="input-base" {...register('type')}>
                  <option value="PUBLIC">CÔNG KHAI (Public)</option>
                  <option value="PRIVATE">NHÓM KÍN (Private)</option>
                </select>
              </div>
            </div>

            <div className="form-field">
              <label>Ảnh bìa lớp học <span className="required">*</span></label>
              <div 
                className="upload-box" 
                onClick={() => fileInputRef.current?.click()}
                style={{ 
                  backgroundImage: previewUrl ? `url(${previewUrl})` : 'none',
                  backgroundSize: 'cover',
                  backgroundPosition: 'center'
                }}
              >
                {!previewUrl && (
                  <div className="upload-placeholder">
                    <ImageIcon size={32} />
                    <span>Tải ảnh lên (Max 20MB)</span>
                  </div>
                )}
                {previewUrl && <div className="upload-overlay">Thay đổi ảnh</div>}
                <input
                  type="file"
                  ref={fileInputRef}
                  style={{ display: 'none' }}
                  onChange={handleFileChange}
                  accept="image/*"
                />
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button type="button" className="btn-cancel" onClick={onClose} disabled={isSubmitting}>Hủy bỏ</button>
            <button type="submit" className="btn-submit" disabled={isSubmitting}>
              {isSubmitting ? 'Đang xử lý...' : 'Xác nhận tạo'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
