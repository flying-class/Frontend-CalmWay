import { useEffect, useState, useCallback } from 'react';
import { Search, FileSpreadsheet, LayoutGrid } from 'lucide-react';
import toast from 'react-hot-toast';
import { motion } from 'framer-motion';
import { 
  fetchStudentsApi, 
  searchStudentsApi, 
  fetchStudentStatsApi, 
  exportStudentsExcelApi,
  type Student, 
  type StudentStats as StatsType,
  type PaginationInfo 
} from '@features/teacher/students/api';

import { StudentStats } from '@features/teacher/students/ui/StudentStats';
import { StudentTable } from '@features/teacher/students/ui/StudentTable';
import { StudentDetailModal } from '@features/teacher/students/ui/StudentDetailModal';
import './TeacherStudentsPage.css';

export function TeacherStudentsPage() {
  // --- States ---
  const [students, setStudents] = useState<Student[]>([]);
  const [stats, setStats] = useState<StatsType | null>(null);
  const [pagination, setPagination] = useState<PaginationInfo | null>(null);
  
  const [loading, setLoading] = useState(true);
  const [loadingStats, setLoadingStats] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  
  const [searchQuery, setSearchQuery] = useState('');
  const [skip, setSkip] = useState(0);
  const take = 10;

  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

  // --- Actions ---

  const loadStats = useCallback(async () => {
    try {
      setLoadingStats(true);
      const res = await fetchStudentStatsApi();
      setStats(res?.data || null);
    } catch (err) {
       console.error('Lỗi tải thống kê:', err);
    } finally {
      setLoadingStats(false);
    }
  }, []);

  const loadStudents = useCallback(async (q: string, start: number) => {
    try {
      setLoading(true);
      let res;
      if (q.trim()) {
        res = await searchStudentsApi(q, start, take);
      } else {
        res = await fetchStudentsApi(start, take);
      }
      
      setStudents(res.data || []);
      setPagination(res.pagination || null);
    } catch (err) {
      console.error('Lỗi tải học sinh:', err);
      toast.error('Có lỗi xảy ra khi tải danh sách học viên.');
    } finally {
      setLoading(false);
    }
  }, [take]);

  // Initial load
  useEffect(() => {
    loadStats();
    loadStudents('', 0);
  }, [loadStats, loadStudents]);

  // Debounce Search
  useEffect(() => {
    const timer = setTimeout(() => {
      setSkip(0);
      loadStudents(searchQuery, 0);
    }, 600);
    return () => clearTimeout(timer);
  }, [searchQuery, loadStudents]);

  // Handle Export Excel
  const handleExportExcel = async () => {
    try {
      setIsExporting(true);
      const toastId = toast.loading('Đang chuẩn bị file Excel...');
      
      const response = await exportStudentsExcelApi();
      
      // Tạo blob và download
      const blob = new Blob([response.data as any], { 
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' 
      });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'Danh_sach_hoc_vien_CalmWay_2024.xlsx');
      document.body.appendChild(link);
      link.click();
      
      // Cleanup
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
      
      toast.success('Xuất file thành công!', { id: toastId });
    } catch (err) {
      console.error('Lỗi xuất Excel:', err);
      toast.error('Không thể xuất file. Vui lòng thử lại sau.');
    } finally {
      setIsExporting(false);
    }
  };

  const handleOpenDetail = (id: string) => {
    setSelectedStudentId(id);
    setIsDetailOpen(true);
  };

  return (
    <motion.div 
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6 }}
      className="min-h-screen bg-gray-50/10 p-8 space-y-8"
    >
      {/* 1. Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div className="flex items-center space-x-3">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center text-white shadow-lg shadow-indigo-200">
            <LayoutGrid size={24} />
          </div>
          <div>
            <h1 className="text-3xl font-black text-gray-900 tracking-tight">Quản lý Học viên</h1>
            <p className="text-gray-500 text-sm font-medium italic mt-0.5 whitespace-nowrap">Theo dõi chi tiết tiến trình và hồ sơ học tập của học viên.</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-3 w-full md:w-auto">
          <button 
            onClick={handleExportExcel}
            disabled={isExporting}
            className="flex-1 md:flex-none inline-flex items-center justify-center px-5 py-2.5 bg-green-50 text-green-700 font-bold text-sm rounded-xl border-2 border-green-100 hover:bg-green-100 transition-all hover:scale-[1.02] shadow-sm disabled:opacity-50"
          >
            <FileSpreadsheet size={18} className="mr-2" />
            {isExporting ? 'Đang xuất file...' : 'Export Excel'}
          </button>
        </div>
      </div>

      {/* 2. Stats Section */}
      <div className="animate-in fade-in slide-in-from-top-4 duration-1000">
        <StudentStats stats={stats} loading={loadingStats} />
      </div>

      {/* 3. Toolbar Section */}
      <div className="flex flex-col md:flex-row gap-4 items-center bg-white p-4 rounded-2xl border border-gray-100 shadow-sm">
        <div className="relative flex-1 group">
          <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 group-focus-within:text-indigo-600 transition-colors" size={20} />
          <input 
            type="text" 
            placeholder="Tìm kiếm theo Tên, Email hoặc Số điện thoại..."
            className="w-full pl-12 pr-4 py-3 bg-gray-50/50 border-2 border-transparent rounded-1.5xl focus:outline-none focus:bg-white focus:border-indigo-600/20 text-sm font-medium transition-all"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        
        <div className="flex items-center space-x-2">
           <div className="px-4 py-2 bg-gray-50 rounded-xl text-xs font-bold text-gray-400 border border-gray-100">
              {loading ? 'Đang tìm...' : `Tìm thấy ${pagination?.total || 0} kết quả`}
           </div>
        </div>
      </div>

      {/* 4. Main Table Section */}
      <StudentTable 
        students={students} 
        loading={loading} 
        onViewDetail={handleOpenDetail} 
      />

      {/* 5. Pagination */}
      {!loading && pagination && pagination.total > take && (
        <div className="flex justify-center items-center space-x-4 pt-4">
           <button 
              onClick={() => setSkip(Math.max(0, skip - take))}
              disabled={skip === 0}
              className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-indigo-600 disabled:opacity-30"
           >
              Trước
           </button>
           <span className="text-xs font-black text-indigo-600 px-3 py-1 bg-indigo-50 rounded-lg">
              Trang {Math.floor(skip / take) + 1}
           </span>
           <button 
              onClick={() => setSkip(skip + take)}
              disabled={!pagination.hasMore}
              className="px-4 py-2 text-sm font-bold text-gray-500 hover:text-indigo-600 disabled:opacity-30"
           >
              Kế tiếp
           </button>
        </div>
      )}

      {/* Profile Detail Drawer */}
      <StudentDetailModal 
        isOpen={isDetailOpen} 
        onClose={() => setIsDetailOpen(false)} 
        studentId={selectedStudentId} 
      />
    </motion.div>
  );
}
