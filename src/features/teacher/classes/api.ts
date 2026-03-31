import { axiosClient } from '@shared/api/axiosClient';

// POST /api/v1/classes - Multipart form data
export const createClassApi = async (formData: FormData) => {
  return axiosClient.post('/classes', formData);
};

// PATCH /api/v1/classes/:id - Multipart form data
export const updateClassApi = async (id: string, formData: FormData) => {
  return axiosClient.patch(`/classes/${id}`, formData);
};

// DELETE /api/v1/classes/:id - Soft delete
export const deleteClassApi = async (id: string) => {
  return axiosClient.delete(`/classes/${id}`);
};

// GET /api/v1/classes - Fetch active classes
export const fetchClassesApi = async () => {
  return axiosClient.get('/classes'); 
};

// GET /api/v1/classes/trash - Fetch trashed classes
export const fetchTrashedClassesApi = async () => {
  return axiosClient.get('/classes/trash');
};

// PATCH /api/v1/classes/:id/restore - Restore from trash
export const restoreClassApi = async (id: string) => {
  return axiosClient.patch(`/classes/${id}/restore`);
};
