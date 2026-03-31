import React from 'react';
import { UserX } from 'lucide-react';

interface Member {
  id: string; // enrollment id
  studentId: string;
  status: 'ACTIVE' | 'DROPPED';
  student?: {
    fullName: string;
    email: string;
    avatar?: string;
  };
}

interface MembersTableProps {
  members: Member[];
  loading: boolean;
  onRemoveMember: (studentId: string, name: string) => void;
}

export const MembersTable: React.FC<MembersTableProps> = ({ members, loading, onRemoveMember }) => {
  if (loading) {
    return (
      <div className="flex justify-center items-center py-10 text-gray-500">
        <div className="w-6 h-6 border-2 border-indigo-500 border-t-transparent rounded-full animate-spin mr-3"></div>
        Đang đồng bộ danh sách học sinh...
      </div>
    );
  }

  if (members.length === 0) {
    return (
      <div className="text-center py-12 bg-gray-50 rounded-xl border border-dashed border-gray-300">
        <div className="text-gray-400 mb-2">🎓</div>
        <p className="text-gray-500 italic">Lớp học chưa có học sinh nào đăng ký.</p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200">
      <table className="w-full text-left border-collapse bg-white">
        <thead>
          <tr className="bg-gray-50 border-b border-gray-200">
            <th className="py-4 px-6 text-sm font-semibold text-gray-600">Học sinh</th>
            <th className="py-4 px-6 text-sm font-semibold text-gray-600">Email / MSV</th>
            <th className="py-4 px-6 text-sm font-semibold text-gray-600 text-center">Trạng thái (Status)</th>
            <th className="py-4 px-6 text-sm font-semibold text-gray-600 text-right">Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {members.map((m) => {
            const studentName = m.student?.fullName || 'Học sinh ẩn danh';
            const studentEmail = m.student?.email || m.studentId;
            const isActive = m.status === 'ACTIVE';

            return (
              <tr key={m.id} className="border-b border-gray-100 hover:bg-indigo-50/30 transition-colors">
                <td className="py-4 px-6">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 font-bold overflow-hidden">
                      {m.student?.avatar ? (
                        <img src={m.student.avatar} alt="Avatar" className="w-full h-full object-cover" />
                      ) : (
                        studentName.substring(0, 2).toUpperCase()
                      )}
                    </div>
                    <span className="font-semibold text-gray-800">{studentName}</span>
                  </div>
                </td>
                <td className="py-4 px-6">
                  <div className="text-sm text-gray-500">{studentEmail}</div>
                </td>
                <td className="py-4 px-6 text-center">
                  <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold ${
                    isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
                  }`}>
                    {isActive ? '● Đang học' : 'Thôi học (Dropped)'}
                  </span>
                </td>
                <td className="py-4 px-6 text-right">
                  {isActive && (
                    <button 
                      onClick={() => onRemoveMember(m.studentId, studentName)}
                      className="inline-flex items-center gap-2 px-3 py-1.5 bg-red-50 text-red-600 hover:bg-red-100 hover:text-red-700 rounded-lg text-sm font-semibold transition-all shadow-sm"
                      title="Chuyển trạng thái sang DROPPED"
                    >
                      <UserX size={16} /> Cho thôi học
                    </button>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
};
