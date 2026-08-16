import { useAuth } from '@/lib/contexts/AuthContext';
import { apiRequest } from '@/lib/apiRequest';

export const useApi = () => {
  const { token } = useAuth();

  const get = <T = any>(url: string) =>
    apiRequest<T>({ url, method: 'GET', token });

  const post = <T = any>(url: string, data?: any) =>
    apiRequest<T>({ url, method: 'POST', body: data, token });

  const put = <T = any>(url: string, data?: any) =>
    apiRequest<T>({ url, method: 'PUT', body: data, token });

  const del = <T = any>(url: string) =>
    apiRequest<T>({ url, method: 'DELETE', token });

  return { get, post, put, delete: del, request: apiRequest };
};
