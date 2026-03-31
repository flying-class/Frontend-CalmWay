import { useState } from 'react';
import { registerMockApi, type RegisterPayload } from '../api';

export function useRegister() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const executeRegister = async (payload: RegisterPayload) => {
    setIsLoading(true);
    setError(null);
    setSuccessMessage(null);

    try {
      const response = await registerMockApi(payload);
      setSuccessMessage(response.message);
      return response;
    } catch (err: any) {
      setError(err.message || 'Đã có lỗi xảy ra khi đăng ký');
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  return { executeRegister, isLoading, error, successMessage };
}
