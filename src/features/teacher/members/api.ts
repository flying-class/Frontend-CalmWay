import { axiosClient } from '@shared/api/axiosClient';

export const getClassMembersApi = async (classId: string) => {
  return axiosClient.get(`/class-members/class/${classId}`);
};

export const addClassMemberApi = async (classId: string, studentId: string) => {
  return axiosClient.post(`/class-members`, { classId, studentId });
};

export const removeClassMemberApi = async (classId: string, studentId: string) => {
  return axiosClient.delete(`/class-members/class/${classId}/student/${studentId}`);
};
