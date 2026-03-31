import { Users } from 'lucide-react';
import type { StudentStats as StudentStatsType } from '../api';

interface StudentStatsProps {
  stats: StudentStatsType | null;
  loading: boolean;
}

export function StudentStats({ stats, loading }: StudentStatsProps) {
  if (loading) {
    return (
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex items-center space-x-4 animate-pulse">
        <div className="w-14 h-14 bg-gray-100 rounded-2xl"></div>
        <div className="flex-1 space-y-2">
          <div className="h-4 bg-gray-100 rounded w-1/3"></div>
          <div className="h-6 bg-gray-100 rounded w-1/4"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-md">
      <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 hover:shadow-md transition-shadow flex items-center space-x-4">
        <div className="w-14 h-14 bg-indigo-50 text-indigo-600 rounded-2xl flex items-center justify-center">
          <Users size={28} />
        </div>
        <div>
          <p className="text-sm font-medium text-gray-500 uppercase tracking-wider">Tổng số học viên</p>
          <h3 className="text-3xl font-bold text-gray-900 mt-0.5">
            {stats?.totalStudents?.toLocaleString('vi-VN') || 0}
          </h3>
        </div>
      </div>
    </div>
  );
}
