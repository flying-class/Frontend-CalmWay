import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { getClassMembersApi, addClassMemberApi, removeClassMemberApi } from '@features/teacher/members/api';
import { MembersTable } from '@features/teacher/members/ui/MembersTable';
import { AddMemberForm } from '@features/teacher/members/ui/AddMemberForm';
import { Download, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import * as xlsx from 'xlsx';

export function TeacherClassMembersPage() {
  const { classId } = useParams();
  const [members, setMembers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [adding, setAdding] = useState(false);

  const loadMembers = async () => {
    if (!classId) return;
    try {
      setLoading(true);
      const res = await getClassMembersApi(classId);
      const data = (res as any)?.data || res;
      setMembers(Array.isArray(data) ? data : (data as any)?.data || []);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách học sinh:', err);
      toast.error('Không thể tải danh sách lớp học');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMembers();
  }, [classId]);

  const handleAddMember = async (studentIdStr: string) => {
    if (!studentIdStr || !classId) return;
    try {
      setAdding(true);
      await addClassMemberApi(classId, studentIdStr);
      loadMembers();
      toast.success('Đã ghi danh học sinh thành công!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi thêm thành viên');
    } finally {
      setAdding(false);
    }
  };

  const handleRemoveMember = async (studentId: string, name: string) => {
    if (!window.confirm(`Bạn có chắc muốn XÓA học viên ${name} khỏi lớp này?`)) return;
    try {
      await removeClassMemberApi(classId!, studentId);
      loadMembers();
      toast.success('Đã chuyển trạng thái sang Thôi học!');
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Lỗi khi thao tác xóa');
    }
  };

  // Tính năng xuất dữ liệu ra file Excel
  const exportToExcel = () => {
    if (members.length === 0) {
       toast.error('Lớp học chưa có sinh viên nào để xuất!');
       return;
    }
    const excelData = members.map((m, index) => ({
      'STT': index + 1,
      'Student ID (Mã SV)': m.studentId || m.id,
      'Họ và Tên': m.student?.fullName || m.fullName || 'Ẩn danh',
      'Email': m.student?.email || 'Chưa cung cấp',
      'Trạng thái': m.status === 'ACTIVE' ? 'Đang theo học' : 'Đã thôi học',
    }));

    const worksheet = xlsx.utils.json_to_sheet(excelData);
    const workbook = xlsx.utils.book_new();
    xlsx.utils.book_append_sheet(workbook, worksheet, 'DanhSachLop');
    xlsx.writeFile(workbook, `DanhSachLop_${classId?.substring(0,8)}.xlsx`);
    toast.success('Đã tải xuống file nhập điểm Excel!');
  };

  return (
    <div className="px-6 py-6 max-w-7xl mx-auto">
      <div className="mb-8 flex flex-col md:flex-row md:justify-between md:items-end gap-4">
        <div>
          <Link to="/teacher/classes" className="text-gray-500 hover:text-indigo-600 text-sm font-medium flex items-center gap-2 mb-4 transition-colors">
            ← Quay lại Tổng Quan Lớp Học
          </Link>
          <h2 className="text-3xl font-bold text-gray-900 mt-2 flex items-center gap-3">
            <Users className="text-indigo-600 w-8 h-8" />
            Quản Lý Học Viên Lớp
          </h2>
          <p className="text-gray-500 text-sm mt-2">Duyệt danh sách, thêm thành viên mới và xuất danh sách nhập điểm thi.</p>
        </div>
        
        <button 
           onClick={exportToExcel}
           className="flex items-center gap-2 px-5 py-2.5 bg-emerald-50 text-emerald-700 font-semibold rounded-lg hover:bg-emerald-100 hover:text-emerald-800 border border-emerald-200 shadow-sm transition-all"
        >
           <Download size={18} />
           Xuất file Excel
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 items-start">
        {/* VÙNG 1: Danh sách học sinh */}
        <div className="lg:col-span-3 bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
          <h3 className="text-xl font-bold text-gray-800 mb-6 flex items-center gap-2">
            Hồ sơ học sinh <span className="text-indigo-600 bg-indigo-50 px-3 flex items-center justify-center rounded-full text-sm h-6">{members.length}</span>
          </h3>
          <MembersTable 
            members={members} 
            loading={loading} 
            onRemoveMember={handleRemoveMember} 
          />
        </div>

        {/* VÙNG 2: Nhập số liệu */}
        <div className="lg:col-span-1 flex flex-col gap-6">
           <AddMemberForm onAdd={handleAddMember} loading={adding} />
        </div>
      </div>
    </div>
  );
}
