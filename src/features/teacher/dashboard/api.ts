import { axiosClient } from '@shared/api/axiosClient';

export interface DashboardStats {
  totalClasses: number;
  totalStudents: number;
  totalRevenue: number;
  popularClass: {
    id: string;
    title: string;
    currentStudents: number;
  } | null;
  averageRating?: number | null;
}

export const fetchDashboardStatsApi = async () => {
  return axiosClient.get('/classes/teacher/dashboard/stats');
};

export interface Review {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  class?: {
    id: string;
    title: string;
  };
  student?: {
    id: string;
    email: string;
    profile?: {
      fullName?: string;
      avatar?: string;
    } | null;
  };
}

export const fetchTeacherReviewsApi = async () => {
  // Use the requested API endpoint
  return axiosClient.get('/classes/reviews/detailed');
};
