import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Users, MessageSquare, Folder, Sparkles, Download, FileEdit, Plus, Trash2 } from 'lucide-react';
import { AIAssistantWizard } from '@features/teacher/quiz/ui/AIAssistantWizard';

import { getClassMembersApi, addClassMemberApi, removeClassMemberApi } from '@features/teacher/members/api';
import { MembersTable } from '@features/teacher/members/ui/MembersTable';
import { AddMemberForm } from '@features/teacher/members/ui/AddMemberForm';
import toast from 'react-hot-toast';
import * as xlsx from 'xlsx';

const TABS = [
  { id: 'members', label: 'Quản lý Học viên', icon: Users },
  { id: 'chat', label: 'Đoạn Chat', icon: MessageSquare },
  { id: 'docs', label: 'Tài liệu', icon: Folder },
  { id: 'quiz', label: 'Tạo Bài Kiểm Tra', icon: FileEdit },
  { id: 'ai', label: 'Pháp sư AI', icon: Sparkles },
];

export function TeacherClassDetailPage() {
  const { classId } = useParams();
  
  const query = new URLSearchParams(window.location.search);
  const defaultTab = query.get('tab') || 'members';
  const [activeTab, setActiveTab] = useState(defaultTab);

  // === MEMBERS LOGIC === //
  const [members, setMembers] = useState<any[]>([]);
  const [membersLoading, setMembersLoading] = useState(true);
  const [addingMember, setAddingMember] = useState(false);

  const loadMembers = useCallback(async () => {
    if (!classId) return;
    try {
      setMembersLoading(true);
      const res = await getClassMembersApi(classId);
      const data = (res as any)?.data || res;
      setMembers(Array.isArray(data) ? data : (data as any)?.data || []);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách:', err);
    } finally {
      setMembersLoading(false);
    }
  }, [classId]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  const handleAddMember = async (studentIdStr: string) => {
    if (!studentIdStr || !classId) return;
    try {
      setAddingMember(true);
      await addClassMemberApi(classId, studentIdStr);
      loadMembers();
      toast.success('Đã ghi danh học sinh thành công!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi thêm thành viên');
    } finally {
      setAddingMember(false);
    }
  };

  const handleRemoveMember = async (studentId: string, name: string) => {
    if (!window.confirm(`Bạn có chắc muốn cho thôi học viên ${name}?`)) return;
    try {
      await removeClassMemberApi(classId!, studentId);
      loadMembers();
      toast.success('Đã chuyển trạng thái sang Thôi học!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi xóa học viện');
    }
  };

  const exportToExcel = () => {
    if (members.length === 0) {
       toast.error('Lớp học chưa có sinh viên nào!');
       return;
    }
    const excelData = members.map((m, index) => ({
      'STT': index + 1,
      'Student ID': m.studentId || m.id,
      'Họ và Tên': m.student?.fullName || m.fullName || 'Ẩn danh',
      'Email': m.student?.email || 'Chưa cung cấp',
      'Trạng thái': m.status === 'ACTIVE' ? 'Đang học' : 'Thôi học',
    }));
    const worksheet = xlsx.utils.json_to_sheet(excelData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'DanhSach');
    xlsx.writeFile(workbook, `DanhSachLop_${classId?.substring(0,8)}.xlsx`);
  };

  return (
    <div className="px-6 py-6 max-w-7xl mx-auto min-h-screen flex flex-col font-sans">
      
      {/* Header khu vực */}
      <div className="mb-6">
        <Link 
          to="/teacher/classes" 
          className="text-gray-500 hover:text-indigo-600 font-medium flex items-center gap-2 transition-colors w-fit mb-4"
        >
          <span className="text-lg text-indigo-500">←</span> Quay lại Tổng Quan Lớp Học
        </Link>
        <h2 className="text-3xl font-extrabold text-gray-900 mb-1">Trung tâm Điều hành Lớp học</h2>
        <p className="text-gray-500 font-medium">Bảng điều hướng thông minh để quản lý mọi hoạt động của lớp.</p>
      </div>

      {/* Điều hướng ngang (Tabs) với Framer Motion */}
      <div className="flex border-b-2 border-gray-100 mb-8 overflow-x-auto whitespace-nowrap scrollbar-hide">
        {TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          const Icon = tab.icon;
          
          return (
            <button
              key={tab.id}
              onClick={() => {
                setActiveTab(tab.id);
                window.history.replaceState(null, '', `?tab=${tab.id}`);
              }}
              className={`relative flex items-center gap-2 py-4 px-6 md:px-10 text-base font-bold transition-all
                ${isActive ? 'text-indigo-700' : 'text-gray-500 hover:text-gray-800 hover:bg-gray-50'}`}
            >
              <Icon size={20} className={isActive ? 'text-indigo-600' : 'text-gray-400'} />
              {tab.label}
              
              {isActive && (
                <motion.div
                  layoutId="active-tab-indicator"
                  className="absolute bottom-[-2px] left-0 right-0 h-1 bg-indigo-600 rounded-t-full shadow-[0_-2px_8px_rgba(79,70,229,0.5)]"
                  transition={{ type: "spring", stiffness: 300, damping: 30 }}
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Khu vực Render Tab Nội dung */}
      <div className="flex-1 animate-fadeIn">
        {/* Tab Danh sách (Đã Gộp Lại) */}
        {activeTab === 'members' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-6">
            <div className="flex justify-between items-end mb-4">
              <div>
                <h3 className="text-2xl font-bold flex items-center gap-2 text-gray-800">
                  Hồ sơ học sinh <span className="bg-indigo-100 text-indigo-700 px-3 py-0.5 rounded-full text-sm font-bold">{members.length}</span>
                </h3>
              </div>
              <button 
                 onClick={exportToExcel}
                 className="flex items-center gap-2 px-5 py-2.5 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 shadow-emerald-200 shadow-lg transition-all active:scale-95"
              >
                 <Download size={18} /> Xuất Bảng Điểm (Excel)
              </button>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
              <div className="lg:col-span-3 bg-white/70 backdrop-blur-md rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
                <MembersTable 
                  members={members} 
                  loading={membersLoading} 
                  onRemoveMember={handleRemoveMember} 
                />
              </div>
              <div className="lg:col-span-1">
                 <AddMemberForm onAdd={handleAddMember} loading={addingMember} />
              </div>
            </div>
          </motion.div>
        )}

        {/* Tab Chat */}
        {activeTab === 'chat' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
             <div className="flex flex-col items-center justify-center p-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200">
               <MessageSquare size={60} className="text-gray-300 mb-6" />
               <h3 className="text-2xl font-bold text-gray-700">Chat Lớp Học</h3>
               <p className="text-gray-500 mt-2 font-medium">Bảng tin nhóm Zalo thu nhỏ sẽ được tích hợp tại đây.</p>
             </div>
          </motion.div>
        )}

        {/* Tab Docs */}
        {activeTab === 'docs' && (
          <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
             <div className="flex flex-col items-center justify-center p-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200">
               <Folder size={60} className="text-gray-300 mb-6" />
               <h3 className="text-2xl font-bold text-gray-700">Kho Tài Liệu</h3>
               <p className="text-gray-500 mt-2 font-medium">Video Bài giảng và Tệp PDF mở khoá cho học viên.</p>
             </div>
          </motion.div>
        )}

        {/* Tab Tạo Bài Kiểm Tra (Manual Quiz) */}
        {activeTab === 'quiz' && (
          <motion.div 
            initial={{ opacity: 0, y: 10 }} 
            animate={{ opacity: 1, y: 0 }}
            className="space-y-6"
          >
            <div className="flex justify-between items-center bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
               <div>
                 <h3 className="text-2xl font-bold text-gray-800 flex items-center gap-2">
                   <FileEdit className="text-indigo-600" /> Thiết kế Bài Kiểm Tra
                 </h3>
                 <p className="text-gray-500 mt-1">Xây dựng bộ câu hỏi đánh giá năng lực học viên trong lớp.</p>
               </div>
               <button className="flex items-center gap-2 px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-indigo-100 shadow-xl transition-all active:scale-95">
                 <Plus size={20} /> Tạo Đề Thi Mới
               </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm hover:shadow-md transition-shadow relative overflow-hidden group">
                <div className="absolute top-0 left-0 w-2 h-full bg-indigo-500" />
                <div className="flex justify-between items-start mb-4">
                  <span className="bg-indigo-50 text-indigo-700 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider">Trắc nghiệm</span>
                  <div className="flex gap-2">
                    <button className="p-1.5 text-gray-400 hover:text-indigo-600 transition-colors"><FileEdit size={16}/></button>
                    <button className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={16}/></button>
                  </div>
                </div>
                <h4 className="text-lg font-bold text-gray-800 mb-2">Kiểm tra giữa kỳ - Chương 1</h4>
                <div className="space-y-2 mb-6">
                   <div className="flex items-center text-sm text-gray-500 gap-2">
                      <Users size={14} /> 25 Học viên đã nộp
                   </div>
                   <div className="flex items-center text-sm text-gray-500 gap-2">
                      <Sparkles size={14} /> Điểm TB: 8.5
                   </div>
                </div>
                <button className="w-full py-2.5 bg-gray-50 text-gray-700 font-bold rounded-lg hover:bg-gray-100 transition-colors text-sm">
                  Xem kết quả & Chấm điểm
                </button>
              </div>

              <div className="border-2 border-dashed border-gray-200 rounded-2xl flex flex-col items-center justify-center p-8 hover:bg-gray-50 transition-colors cursor-pointer group min-h-[220px]">
                 <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center text-gray-400 group-hover:bg-indigo-50 group-hover:text-indigo-600 transition-all mb-4">
                   <Plus size={24} />
                 </div>
                 <p className="font-bold text-gray-500 group-hover:text-indigo-600">Thêm bài kiểm tra thủ công</p>
              </div>
            </div>
          </motion.div>
        )}

        {/* Tab AI Wizard */}
        {activeTab === 'ai' && (
           <motion.div initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.3 }}>
              <AIAssistantWizard classId={classId!} />
           </motion.div>
        )}
      </div>

    </div>
  );
}
