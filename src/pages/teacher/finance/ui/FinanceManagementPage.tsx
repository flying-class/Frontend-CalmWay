import { useEffect, useState } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  ResponsiveContainer, 
  Cell
} from 'recharts';
import { 
  TrendingUp, 
  BookOpen, 
  Wallet, 
  AlertCircle,
  ChevronRight,
  Filter
} from 'lucide-react';
import { fetchRevenueSummaryApi, fetchMonthlyRevenueApi, type RevenueSummary, type MonthlyRevenue } from '@features/teacher/finance/api';
import toast from 'react-hot-toast';

export function FinanceManagementPage() {
  const [summary, setSummary] = useState<RevenueSummary | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyRevenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('vi-VN').format(val || 0) + 'đ';
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [summaryRes, monthlyRes] = await Promise.all([
          fetchRevenueSummaryApi(),
          fetchMonthlyRevenueApi(2026)
        ]);

        setSummary(summaryRes);
        // Map months to names for chart
        const months = ['Tháng 1', 'Tháng 2', 'Tháng 3', 'Tháng 4', 'Tháng 5', 'Tháng 6', 'Tháng 7', 'Tháng 8', 'Tháng 9', 'Tháng 10', 'Tháng 11', 'Tháng 12'];
        const formattedMonthly = monthlyRes.map(item => ({
          name: months[item.month - 1],
          total: item.total
        }));
        
        setMonthlyData(formattedMonthly as any);
      } catch (err: any) {
        console.error('Lỗi khi tải dữ liệu tài chính:', err);
        setError('Không thể kết nối tới máy chủ. Vui lòng kiểm tra lại kết nối!');
        toast.error('Lỗi tải dữ liệu tài chính');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  if (error) {
    return (
      <div className="flex flex-col items-center justify-center p-20 bg-white rounded-3xl border border-red-100 shadow-sm min-h-[500px]">
        <div className="w-16 h-16 bg-red-50 rounded-full flex items-center justify-center text-red-500 mb-6 group cursor-pointer hover:bg-red-100 transition-colors">
          <AlertCircle size={32} />
        </div>
        <h2 className="text-2xl font-black text-gray-900 mb-2">Đã có lỗi xảy ra</h2>
        <p className="text-gray-500 font-bold mb-8">{error}</p>
        <button 
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-indigo-600 text-white font-black uppercase tracking-widest rounded-2xl hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-100"
        >
          Thử lại ngay
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 space-y-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-black text-gray-900 tracking-tight">Quản lý Tài chính</h1>
          <p className="text-gray-500 font-bold mt-1 uppercase text-[11px] tracking-widest opacity-70">
            Theo dõi doanh thu & Hiệu suất kinh doanh của bạn
          </p>
        </div>
        
        <div className="flex items-center gap-3">
          <button className="flex items-center gap-2 px-5 py-2.5 bg-white border border-gray-200 rounded-2xl text-xs font-black uppercase text-gray-600 shadow-sm hover:border-indigo-500 hover:text-indigo-600 transition-all">
            <Filter size={14} /> Lọc theo năm
          </button>
          <button className="px-6 py-2.5 bg-indigo-600 text-white rounded-2xl text-xs font-black uppercase shadow-lg shadow-indigo-100 hover:bg-indigo-700 transition-all active:scale-95">
            Xuất Báo Cáo
          </button>
        </div>
      </header>

      {/* Section 1: Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {loading ? (
          <>
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-white p-6 rounded-3xl shadow-sm border border-gray-100 animate-pulse h-32">
                <div className="w-12 h-12 bg-gray-100 rounded-2xl mb-4"></div>
                <div className="h-4 w-2/3 bg-gray-100 rounded mb-2"></div>
                <div className="h-6 w-1/2 bg-gray-100 rounded"></div>
              </div>
            ))}
          </>
        ) : (
          <>
            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl hover:shadow-indigo-50 transition-all group overflow-hidden relative">
              <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-125 transition-transform">
                <TrendingUp size={80} className="text-emerald-500" />
              </div>
              <div className="w-14 h-14 bg-emerald-50 text-emerald-600 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <Wallet size={28} />
              </div>
              <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-1.5">Tổng doanh thu thực nhận</p>
              <h3 className="text-3xl font-black text-gray-900 tracking-tight tabular-nums">
                {formatCurrency(summary?.totalRevenue || 0)}
              </h3>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 hover:shadow-xl hover:shadow-purple-50 transition-all group overflow-hidden relative">
              <div className="absolute top-0 right-0 p-10 opacity-10 group-hover:scale-125 transition-transform">
                <BookOpen size={80} className="text-purple-500" />
              </div>
              <div className="w-14 h-14 bg-purple-50 text-purple-600 rounded-2xl flex items-center justify-center mb-6 shadow-inner">
                <BookOpen size={28} />
              </div>
              <p className="text-[11px] font-black uppercase tracking-widest text-gray-400 mb-1.5">Lớp học có doanh thu</p>
              <h3 className="text-3xl font-black text-gray-900 tracking-tight tabular-nums">
                {summary?.revenueByClass?.length || 0} <span className="text-sm font-bold text-gray-400">Lớp học</span>
              </h3>
            </div>

            <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-200 border-dashed flex flex-col items-center justify-center text-center group cursor-pointer hover:bg-white hover:border-indigo-400 transition-all">
              <div className="w-12 h-12 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all mb-3">
                <TrendingUp size={20} />
              </div>
              <p className="text-xs font-bold text-gray-500 group-hover:text-indigo-600">Phân tích tăng trưởng →</p>
            </div>
          </>
        )}
      </div>

      {/* Section 2: Chart */}
      <div className="bg-white p-8 rounded-3xl shadow-sm border border-gray-100 mb-8">
        <div className="flex items-center justify-between mb-10">
          <div>
            <h3 className="text-xl font-extrabold text-gray-900">Biểu đồ doanh thu 2026</h3>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Số liệu thống kê theo từng tháng</p>
          </div>
          <div className="px-4 py-2 bg-slate-50 rounded-xl flex items-center gap-3">
             <div className="flex items-center gap-1.5">
               <div className="w-3 h-3 bg-indigo-600 rounded-full"></div>
               <span className="text-[10px] font-black uppercase text-gray-500">Doanh thu (VNĐ)</span>
             </div>
          </div>
        </div>

        <div className="h-[400px] w-full">
          {loading ? (
            <div className="w-full h-full bg-gray-50 rounded-2xl animate-pulse"></div>
          ) : (
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={monthlyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#6366f1" stopOpacity={1}/>
                    <stop offset="100%" stopColor="#a855f7" stopOpacity={1}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{ fill: '#94a3b8', fontSize: 11, fontWeight: 700 }}
                  tickFormatter={(val) => `${val/1000000}M`}
                />
                <Tooltip 
                  cursor={{ fill: '#f8fafc' }}
                  content={({ active, payload }) => {
                    if (active && payload && payload.length) {
                      return (
                        <div className="bg-gray-900 text-white p-4 rounded-2xl shadow-2xl border border-gray-800">
                          <p className="text-[10px] font-black uppercase tracking-widest text-gray-400 mb-1">{payload[0].payload.name}</p>
                          <p className="text-lg font-black">{formatCurrency(payload[0].value as number)}</p>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Bar 
                  dataKey="total" 
                  radius={[8, 8, 0, 0]} 
                  barSize={40}
                >
                  {monthlyData.map((_entry, index) => (
                    <Cell key={`cell-${index}`} fill="url(#barGradient)" />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </div>
      </div>

      {/* Section 3: Table Details */}
      <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-8 border-b border-gray-50 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-extrabold text-gray-900 tracking-tight">Chi tiết doanh thu lớp học</h3>
            <p className="text-xs font-bold text-gray-400 uppercase tracking-widest mt-1">Danh sách tất cả các lớp có phát sinh doanh thu</p>
          </div>
          <button className="text-indigo-600 text-xs font-black uppercase tracking-widest hover:underline flex items-center gap-1">
            Xem tất cả <ChevronRight size={14} />
          </button>
        </div>
        
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-slate-50/50">
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-gray-400">Mã lớp</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-gray-400">Tên lớp học</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-gray-400 text-right">Tổng doanh thu</th>
                <th className="px-8 py-5 text-[11px] font-black uppercase tracking-widest text-gray-400 text-center">Trạng thái</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {loading ? (
                <>
                  {[1, 2, 3].map(i => (
                    <tr key={i} className="animate-pulse">
                      <td className="px-8 py-6"><div className="h-4 w-12 bg-gray-100 rounded"></div></td>
                      <td className="px-8 py-6"><div className="h-4 w-48 bg-gray-100 rounded"></div></td>
                      <td className="px-8 py-6"><div className="h-4 w-24 bg-gray-100 rounded ml-auto"></div></td>
                      <td className="px-8 py-6"><div className="h-4 w-16 bg-gray-100 rounded mx-auto"></div></td>
                    </tr>
                  ))}
                </>
              ) : summary?.revenueByClass?.map((item) => (
                <tr key={item.classId} className="hover:bg-indigo-50/30 transition-colors group">
                  <td className="px-8 py-6">
                    <span className="text-xs font-extrabold text-indigo-600 bg-indigo-50 px-3 py-1.5 rounded-lg group-hover:bg-white group-hover:shadow-sm transition-all">
                      #{item.classId.substring(0, 8).toUpperCase()}
                    </span>
                  </td>
                  <td className="px-8 py-6">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-gray-400 group-hover:bg-white group-hover:shadow-md transition-all">
                        <BookOpen size={18} />
                      </div>
                      <span className="text-sm font-bold text-gray-800 group-hover:text-indigo-600">{item.title}</span>
                    </div>
                  </td>
                  <td className="px-8 py-6 text-right">
                    <span className="text-sm font-black text-gray-900">{formatCurrency(item.revenue)}</span>
                  </td>
                  <td className="px-8 py-6 text-center">
                    <span className="text-[10px] font-black uppercase px-3 py-1.5 bg-emerald-50 text-emerald-600 rounded-full border border-emerald-100">
                      Ổn định
                    </span>
                  </td>
                </tr>
              )) || (
                <tr>
                  <td colSpan={4} className="px-8 py-20 text-center text-gray-400 font-bold italic">
                    Chưa có lớp học nào phát sinh doanh thu.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
