import { Eye, CheckCircle, Phone, Mail, Calendar, Users } from 'lucide-react';
import type { Student } from '../api';

interface StudentTableProps {
  students: Student[];
  loading: boolean;
  onViewDetail: (studentId: string) => void;
}

export function StudentTable({ students, loading, onViewDetail }: StudentTableProps) {
  const getAvatarUrl = (url?: string) => {
    if (!url) return 'https://ui-avatars.com/api/?name=User&background=6366f1&color=fff';
    if (url.startsWith('/uploads')) return `http://localhost:3000${url}`;
    return url;
  };

  const formatDate = (dateString?: string) => {
    if (!dateString) return '--/--/----';
    const d = new Date(dateString);
    if (isNaN(d.getTime())) return dateString;
    return d.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric'
    });
  };

  if (loading) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b border-gray-100">
            <tr>
              <th className="py-4 px-6 h-12 bg-gray-50/50"></th>
            </tr>
          </thead>
          <tbody>
            {[1, 2, 3, 4, 5].map((i) => (
              <tr key={i} className="border-b border-gray-100 last:border-0 border-dashed animate-pulse">
                <td className="py-5 px-6">
                  <div className="h-10 bg-gray-100 rounded-lg w-full"></div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  if (students.length === 0) {
    return (
      <div className="bg-white rounded-2xl p-12 text-center border-2 border-dashed border-gray-100 flex flex-col items-center">
        <div className="text-gray-200 mb-4 animate-bounce">
          <Users size={64} strokeWidth={1} />
        </div>
        <h3 className="text-xl font-bold text-gray-800">Không tìm thấy học viên nào</h3>
        <p className="text-gray-500 mt-1">Vui lòng thử từ khóa khác hoặc quay lại sau.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse min-w-[1000px]">
          <thead>
            <tr className="bg-gray-50/80 border-b border-gray-100">
              <th className="py-5 px-6 font-semibold text-gray-600 text-xs uppercase tracking-wider">Học viên</th>
              <th className="py-5 px-6 font-semibold text-gray-600 text-xs uppercase tracking-wider">Liên hệ</th>
              <th className="py-5 px-6 font-semibold text-gray-600 text-xs uppercase tracking-wider">Lớp đang tham gia</th>
              <th className="py-5 px-6 font-semibold text-gray-600 text-xs uppercase tracking-wider">Ngày tham gia</th>
              <th className="py-5 px-6 font-semibold text-gray-600 text-xs uppercase tracking-wider">Trạng thái</th>
              <th className="py-5 px-6 font-semibold text-gray-600 text-xs uppercase tracking-wider text-center">Tùy chọn</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {students.map((student) => (
              <tr key={student.id} className="hover:bg-gray-50/50 transition-all group">
                {/* 1. Học viên */}
                <td className="py-5 px-6">
                  <div className="flex items-center space-x-3">
                    <div className="relative">
                      <img 
                        src={getAvatarUrl(student.profile?.avatar)} 
                        alt={student.profile?.fullName || 'Học viên'} 
                        className="w-12 h-12 rounded-full border-2 border-white shadow-sm ring-2 ring-gray-50 object-cover" 
                      />
                      {student.isVerified && (
                        <div className="absolute -bottom-0.5 -right-0.5 bg-white rounded-full p-0.5">
                          <CheckCircle className="text-green-500" size={14} fill="currentColor" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="font-bold text-gray-900 leading-tight group-hover:text-indigo-600 transition-colors">
                        {student.profile?.fullName || 'Học viên ẩn danh'}
                      </p>
                      <span className="text-[10px] uppercase font-bold text-gray-400 mt-1 block tracking-wider">ID: #{student.id.slice(0, 8)}</span>
                    </div>
                  </div>
                </td>

                {/* 2. Liên hệ */}
                <td className="py-5 px-6">
                  <div className="flex flex-col space-y-1">
                    <div className="flex items-center text-sm text-gray-700">
                      <Mail size={14} className="mr-1.5 text-gray-400" />
                      {student.email}
                    </div>
                    <div className="flex items-center text-xs text-gray-400">
                      <Phone size={12} className="mr-1.5" />
                      {student.profile?.phone || 'Chưa cập nhật SĐT'}
                    </div>
                  </div>
                </td>

                {/* 3. Lớp đang tham gia */}
                <td className="py-5 px-6 align-top">
                  <div className="flex flex-wrap gap-1.5 max-w-[280px]">
                    {student.enrollments && student.enrollments.length > 0 ? (
                      student.enrollments.map((enr) => (
                        <span key={enr.id} className="inline-flex items-center px-2.5 py-1 rounded-md text-[11px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-100/50 shadow-sm whitespace-nowrap">
                          {enr.class?.title}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-gray-300 italic">Chưa ghi danh lớp học</span>
                    )}
                  </div>
                </td>

                {/* 4. Ngày tham gia */}
                <td className="py-5 px-6 text-gray-600 text-sm">
                  <div className="flex items-center">
                    <Calendar size={14} className="mr-1.5 text-gray-400" />
                    {formatDate(student.createdAt)}
                  </div>
                </td>

                {/* 5. Trạng thái */}
                <td className="py-5 px-6">
                  {student.isVerified ? (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-green-50 text-green-700 border border-green-100">
                      <div className="w-1.5 h-1.5 rounded-full bg-green-500 mr-1.5 animate-pulse" />
                      Đã xác thực
                    </span>
                  ) : (
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-gray-50 text-gray-500 border border-gray-200">
                      Chưa xác thực
                    </span>
                  )}
                </td>

                {/* 6. Hành động */}
                <td className="py-5 px-6 text-center">
                  <button 
                    onClick={() => onViewDetail(student.id)}
                    className="inline-flex items-center justify-center p-2 rounded-xl bg-gray-50 hover:bg-indigo-600 hover:text-white text-gray-400 transition-all shadow-sm hover:shadow-md"
                    title="Xem chi tiết hồ sơ"
                  >
                    <Eye size={18} />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
