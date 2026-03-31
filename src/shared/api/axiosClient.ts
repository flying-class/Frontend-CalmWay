import axios from 'axios';

// Giao tiếp với Vite proxy /api
export const axiosClient = axios.create({
  baseURL: '/api/v1',
  // Không đặt Content-Type mặc định để trình duyệt tự xử lý multipart/form-data
});

// Thêm Interceptor tự động nhúng JWT Token vào header
axiosClient.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('auth_token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`; // Tuân thủ chuẩn Bearer Auth
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Bắt lỗi tổng quát
axiosClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    console.error('API Error:', error.response?.data || error.message);
    return Promise.reject(error);
  }
);
