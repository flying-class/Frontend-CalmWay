import { useState } from 'react';
import { loginMockApi, type LoginPayload } from '../api';

export function useLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const executeLogin = async (payload: LoginPayload) => {
    setIsLoading(true);
    setError(null); // Xóa lỗi cũ trước khi thử lại

    try {
      // Sau này Backend có API thật, chỉ cần đổi loginMockApi thành hàm gọi API thật là xong!
      const response = await loginMockApi(payload);
      
      console.log('Đăng nhập thành công! Token:', response.accessToken);
      console.log('Thông tin user:', response.user);
      
      // Lưu thông tin người dùng vào localStorage để Route Guard kiểm tra
      localStorage.setItem('auth_user', JSON.stringify(response.user));
      localStorage.setItem('auth_token', response.accessToken);
      
      return response; // Trả về data để Form biết là thành công
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra khi đăng nhập');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { executeLogin, isLoading, error };
}