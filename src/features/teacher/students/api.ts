import { axiosClient } from '@shared/api/axiosClient';

// --- Interfaces ---

export interface StudentProfile {
  fullName: string;
  phone: string;
  avatar: string;
  bio?: string;
}

export interface Enrollment {
  id: string;
  class: {
    id: string;
    title: string;
  };
  status: string;
  joinedAt: string;
}

export interface Submission {
  id: string;
  title: string;
  score?: number;
  submittedAt: string;
}

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
}

export interface Student {
  id: string;
  email: string;
  isVerified: boolean;
  createdAt: string;
  profile: StudentProfile;
  enrollments: Enrollment[];
  submissions?: Submission[];
  reviews?: Review[];
}

export interface PaginationInfo {
  total: number;
  skip: number;
  take: number;
  hasMore: boolean;
}

export interface StudentListResponse {
  data: Student[];
  pagination: PaginationInfo;
}

export interface StudentStats {
  totalStudents: number;
  totalEnrollments: number;
  totalActiveClasses?: number;
}

// --- API Calls ---

/**
 * Lấy danh sách học viên (có phân trang)
 */
export const fetchStudentsApi = async (skip: number = 0, take: number = 10): Promise<StudentListResponse> => {
  const res = await axiosClient.get('/teachers/me/students', {
    params: { skip, take }
  });
  return res as any; // Axios Interceptor đã unpack 1 tầng rồi
};

/**
 * Tìm kiếm học viên theo từ khóa (debounce ở UI)
 */
export const searchStudentsApi = async (q: string, skip: number = 0, take: number = 10): Promise<StudentListResponse> => {
  const res = await axiosClient.get('/teachers/me/students/search/query', {
    params: { q, skip, take }
  });
  return res as any;
};

/**
 * Lấy thống kê tổng quan
 */
export const fetchStudentStatsApi = async (): Promise<{ data: StudentStats }> => {
  return axiosClient.get('/teachers/me/students/stats/overview');
};

/**
 * Lấy chi tiết 1 học viên
 */
export const fetchStudentDetailApi = async (studentId: string): Promise<{ data: Student }> => {
  return axiosClient.get(`/teachers/me/students/${studentId}`);
};

/**
 * Xuất file Excel toàn bộ học viên
 * API trả về file binary nên cần responseType: 'blob'
 */
export const exportStudentsExcelApi = () => {
  // Lưu ý: Dùng axiosClient trực tiếp nếu interceptor không can thiệp quá sâu vào data 
  // Hoặc dùng instance axios mới để nhận blob chuẩn xác
  return axiosClient.get('/teachers/me/students/export/all', {
    responseType: 'blob'
  });
};
