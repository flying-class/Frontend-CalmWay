import { useEffect, useState } from 'react';
import { X, Mail, Phone, Calendar, BookOpen, Clock, Activity, FileText, Star, CheckCircle } from 'lucide-react';
import { fetchStudentDetailApi, type Student } from '../api';
import toast from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';

interface StudentDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  studentId: string | null;
}

export function StudentDetailModal({ isOpen, onClose, studentId }: StudentDetailModalProps) {
  const [student, setStudent] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadDetail = async () => {
      if (!studentId || !isOpen) return;
      try {
        setLoading(true);
        const res = await fetchStudentDetailApi(studentId);
        setStudent(res?.data || null);
      } catch (err) {
        console.error('Lỗi tải chi tiết học viên:', err);
        toast.error('Không thể lấy thông tin chi tiết học viên.');
        onClose();
      } finally {
        setLoading(false);
      }
    };

    if (isOpen && studentId) {
      loadDetail();
    }
  }, [isOpen, studentId, onClose]);

  const getAvatarUrl = (url?: string) => {
    if (!url) return 'https://ui-avatars.com/api/?name=User&background=6366f1&color=fff';
    if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
    return url;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '--/--/----';
    return new Date(dateString).toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-[10000] overflow-hidden flex justify-end">
          {/* Overlay */}
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.3 }}
            className="absolute inset-0 bg-gray-900/40 backdrop-blur-sm" 
            onClick={onClose} 
          />

          {/* Side Panel (Right Drawer) */}
          <motion.div 
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 25, stiffness: 200 }}
            className="relative w-full max-w-lg bg-white shadow-2xl h-full flex flex-col"
          >
            {/* Header */}
            <div className="p-4 border-b border-gray-100 flex items-center justify-between bg-white z-10 sticky top-0">
              <h2 className="font-bold text-gray-900 flex items-center">
                <Activity size={18} className="mr-2 text-indigo-600" /> Hồ sơ học viên
              </h2>
              <button 
                onClick={onClose} 
                className="p-2 hover:bg-gray-100 rounded-full text-gray-400 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            {/* Content */}
            {loading ? (
              <div className="flex-1 flex flex-col items-center justify-center space-y-4">
                <div className="w-12 h-12 border-4 border-indigo-600/20 border-t-indigo-600 rounded-full animate-spin"></div>
                <p className="text-sm text-gray-500">Đang tải dữ liệu hồ sơ...</p>
              </div>
            ) : student ? (
              <div className="flex-1 overflow-y-auto custom-scrollbar">
                {/* 1. Profile Header */}
                <div className="p-8 text-center bg-gradient-to-b from-indigo-50/50 to-white">
                  <div className="relative inline-block mb-4">
                    <img 
                      src={getAvatarUrl(student.profile?.avatar)} 
                      alt={student.profile?.fullName} 
                      className="w-32 h-32 rounded-full border-4 border-white shadow-xl mx-auto object-cover ring-1 ring-gray-100" 
                    />
                    {student.isVerified && (
                      <div className="absolute bottom-2 right-2 bg-white rounded-full p-1 shadow-md">
                        <CheckCircle className="text-green-500" size={24} fill="currentColor" />
                      </div>
                    )}
                  </div>
                  <h3 className="text-2xl font-black text-gray-900 tracking-tight">{student.profile?.fullName || 'Học viên ẩn danh'}</h3>
                  <p className="text-indigo-600 font-bold text-xs uppercase tracking-[0.2em] mt-1">ID: {student.id.toUpperCase()}</p>
                  
                  <div className="flex flex-wrap justify-center gap-4 mt-6 text-sm text-gray-500">
                    <div className="flex items-center">
                      <Mail size={16} className="mr-1.5 text-gray-400" />
                      {student.email}
                    </div>
                    <div className="flex items-center">
                      <Phone size={16} className="mr-1.5 text-gray-400" />
                      {student.profile?.phone || 'N/A'}
                    </div>
                    <div className="flex items-center">
                       <Calendar size={16} className="mr-1.5 text-gray-400" />
                       Gia nhập: {formatDate(student.createdAt)}
                    </div>
                  </div>
                </div>

                {/* 2. Biography */}
                <div className="px-8 py-6 border-t border-gray-50">
                  <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center">
                    <FileText size={14} className="mr-1.5" /> Giới thiệu bản thân
                  </h4>
                  <p className="text-gray-600 text-sm leading-relaxed italic bg-gray-50 p-4 rounded-2xl border border-gray-100">
                    {student.profile?.bio || '"Học viên này chưa cung cấp thông tin giới thiệu."'}
                  </p>
                </div>

                {/* 3. Enrollments (Classes) */}
                <div className="px-8 py-6 border-t border-gray-50">
                  <h4 className="text-xs font-black text-gray-400 uppercase tracking-widest mb-4 flex items-center">
                    <BookOpen size={14} className="mr-1.5" /> Khóa học tham gia
                  </h4>
                  <div className="space-y-3">
                    {student.enrollments && student.enrollments.length > 0 ? (
                      student.enrollments.map((enr) => (
                        <div key={enr.id} className="flex items-center justify-between p-4 rounded-2xl border border-gray-100 hover:border-indigo-200 hover:shadow-sm transition-all group">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center font-bold text-xs uppercase">
                              LC
                            </div>
                            <div>
                              <p className="text-sm font-bold text-gray-800 group-hover:text-indigo-600 transition-colors">{enr.class?.title}</p>
                              <div className="flex items-center text-[10px] text-gray-400 mt-0.5">
                                <Clock size={10} className="mr-1" /> Ghi danh ngày {formatDate(enr.joinedAt)}
                              </div>
                            </div>
                          </div>
                          <span className="text-[10px] font-black uppercase px-2 py-1 rounded-full bg-emerald-50 text-emerald-600 border border-emerald-100 shadow-sm">
                            Đang học
                          </span>
                        </div>
                      ))
                    ) : (
                      <div className="text-center py-6 text-gray-300 italic text-sm">
                        Học viên chưa đăng ký lớp học nào.
                      </div>
                    )}
                  </div>
                </div>

                 {/* 4. Submissions & Reviews Summary */}
                 <div className="px-8 py-6 border-t border-gray-50 grid grid-cols-2 gap-4">
                    <div className="bg-amber-50/50 p-4 rounded-2xl border border-amber-100">
                      <div className="flex items-center justify-between text-amber-600 mb-1">
                        <Star size={16} fill="currentColor" />
                        <span className="text-xs font-black uppercase">Đánh giá</span>
                      </div>
                      <p className="text-2xl font-black text-amber-600">{student.reviews?.length || 0}</p>
                    </div>
                    <div className="bg-emerald-50/50 p-4 rounded-2xl border border-emerald-100">
                       <div className="flex items-center justify-between text-emerald-600 mb-1">
                          <FileText size={16} />
                          <span className="text-xs font-black uppercase">Bài nộp</span>
                        </div>
                        <p className="text-2xl font-black text-emerald-600">{student.submissions?.length || 0}</p>
                    </div>
                 </div>
              </div>
            ) : (
              <div className="flex-1 flex items-center justify-center text-gray-400 italic">
                Không tìm thấy thông tin.
              </div>
            )}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
