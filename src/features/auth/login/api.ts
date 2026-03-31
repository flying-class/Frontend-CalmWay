// Định nghĩa kiểu dữ liệu gửi lên
export interface LoginPayload {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  user: {
    id: string;
    email: string;
    role: 'admin' | 'teacher' | 'student';
    kyc_status?: 'NEW' | 'PENDING' | 'APPROVED' | 'REJECTED';
  };
}

// Hàm giả lập API
export const loginMockApi = async (data: LoginPayload): Promise<LoginResponse> => {
  return new Promise((resolve, reject) => {
    // Giả lập thời gian chờ mạng là 1.5 giây
    setTimeout(() => {
      // Giả lập validate: Cố tình bắt lỗi nếu pass ngắn
      if (data.password.length < 6) {
        reject(new Error('Mật khẩu không đúng hoặc quá ngắn!'));
        return;
      }

      // Phân quyền theo email:
      let role: 'admin' | 'teacher' | 'student' = 'student';
      let kyc_status: 'NEW' | 'PENDING' | 'APPROVED' | 'REJECTED' | undefined = undefined;

      const emailLower = data.email.toLowerCase();
      if (emailLower.includes('admin')) {
        role = 'admin';
        kyc_status = 'APPROVED';
      } else if (emailLower.includes('teacher') || emailLower.includes('giaovien')) {
        role = 'teacher';
        kyc_status = 'APPROVED'; // Default duyệt thẳng
        
        // Mẹo cho Frontend test luồng KYC:
        if (emailLower.includes('new')) kyc_status = 'NEW';
        if (emailLower.includes('pending')) kyc_status = 'PENDING';
        if (emailLower.includes('reject')) kyc_status = 'REJECTED';
      }

      // Giả lập thành công
      resolve({
        accessToken: `fake-jwt-token-${role}-123`,
        user: {
          id: `u-${Math.floor(Math.random() * 1000)}`,
          email: data.email,
          role: role,
          kyc_status: kyc_status,
        },
      });
    }, 1500);
  });
};