import { axiosClient } from '@shared/api/axiosClient';

export interface UpdateProfilePayload {
  fullName: string;
  phone: string;
  bio: string;
  degreeUrls: string[];
  experienceYears: number;
}

export const getTeacherProfileApi = async () => {
  return axiosClient.get('/teachers/me/profile');
};

export const updateTeacherProfileApi = async (data: UpdateProfilePayload) => {
  // Thay đổi: Trỏ đúng vào Endpoint NestJS của bạn
  return axiosClient.put('/teachers/me/profile', data);
};
