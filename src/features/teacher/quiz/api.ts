import { axiosClient } from '@shared/api/axiosClient';

/**
 * Gửi dữ liệu (Text/PDF) lên AI Assistant (Wizard)
 * Phục vụ cho chức năng chat tổng quát
 */
export const chatWithAIApi = async (formData: FormData) => {
  return axiosClient.post('/ai-assistant/chat', formData, {
    headers: { 
      'Content-Type': 'multipart/form-data' 
    }
  });
};

/**
 * Gửi file (PDF/Text) hoặc text thuần lên AI để sinh quiz cố định
 * (Giữ lại cấu trúc cũ nếu cần)
 */
export const generateQuizFromAIApi = async (formData: FormData) => {
  return axiosClient.post('/ai/generate-quiz', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
};

export const saveQuizToDBApi = async (classId: string, payload: any) => {
  return axiosClient.post(`/classes/${classId}/quizzes`, payload);
};
