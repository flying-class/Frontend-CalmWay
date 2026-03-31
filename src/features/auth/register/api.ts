export interface RegisterPayload {
  email: string;
  password: string;
  fullName: string;
  role: 'student' | 'teacher';
}

export interface RegisterResponse {
  message: string;
  userId: string;
  requireVerification: boolean;
}

export const registerMockApi = async (data: RegisterPayload): Promise<RegisterResponse> => {
  return new Promise((resolve, reject) => {
    setTimeout(() => {
      if (data.password.length < 6) {
        reject(new Error('Mật khẩu phải từ 6 ký tự trở lên!'));
        return;
      }
      if (!data.email || !data.fullName) {
        reject(new Error('Vui lòng điền đầy đủ thông tin!'));
        return;
      }

      // Giả lập thành công: Yêu cầu xác thực Email theo SRS 2.1
      resolve({
        message: 'Đăng ký thành công! Vui lòng kiểm tra email của bạn để xác thực tài khoản (Mô phỏng OTP/Link).',
        userId: `u-new-${Math.floor(Math.random() * 1000)}`,
        requireVerification: true,
      });
    }, 1500);
  });
};
