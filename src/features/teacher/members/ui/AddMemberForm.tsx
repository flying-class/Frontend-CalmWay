import React, { useState } from 'react';
import { UserPlus } from 'lucide-react';

interface AddMemberFormProps {
  onAdd: (studentId: string) => Promise<void>;
  loading: boolean;
}

export const AddMemberForm: React.FC<AddMemberFormProps> = ({ onAdd, loading }) => {
  const [studentId, setStudentId] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanId = studentId.trim().toLowerCase();
    if (!cleanId) return;
    
    await onAdd(cleanId);
    setStudentId('');
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex items-center gap-3 mb-4">
        <div className="p-2 bg-indigo-50 rounded-lg text-indigo-600">
           <UserPlus size={20} />
        </div>
        <h3 className="text-lg font-bold text-gray-800">Thêm Học Sinh Mới</h3>
      </div>
      
      <p className="text-sm text-gray-500 mb-5">
        Nhập Student ID hoặc CCCD để đăng ký truy cập khóa học cho học viên này.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col gap-4">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">
            Mã định danh Học sinh (Student ID)
          </label>
          <input
            type="text"
            value={studentId}
            onChange={(e) => setStudentId(e.target.value.toLowerCase())}
            required
            placeholder="VD: hs-2024-xyz"
            className="w-full px-4 py-2.5 rounded-lg border border-gray-300 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 text-sm transition-all"
            disabled={loading}
          />
        </div>

        <button
          type="submit"
          disabled={loading || !studentId.trim()}
          className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white rounded-lg font-semibold shadow-sm hover:from-indigo-700 hover:to-purple-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
        >
          {loading ? (
            <>
              <div className="w-4 h-4 border-2 border-white/50 border-t-white rounded-full animate-spin"></div>
              Đang hệ thống hóa...
            </>
          ) : (
             'Ghi danh vào lớp học'
          )}
        </button>
      </form>
    </div>
  );
};
