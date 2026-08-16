import { useAuth } from '@/lib/contexts/AuthContext';
import { ApiResponse } from '@/types';

export const useApi = () => {
  const { token } = useAuth();

  const request = async <T = any>(
    url: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> => {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...options.headers as Record<string, string>,
    };

    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }

    try {
      const response = await fetch(url, {
        ...options,
        headers,
      });

      const data = await response.json();

      if (!response.ok) {
        return {
          success: false,
          error: data.error || `HTTP error! status: ${response.status}`,
        };
      }

      return data;
    } catch (error) {
      console.error('API request failed:', error);
      return {
        success: false,
        error: 'Network error. Please try again.',
      };
    }
  };

  const get = <T = any>(url: string) => request<T>(url, { method: 'GET' });
  const post = <T = any>(url: string, data?: any) => 
    request<T>(url, { method: 'POST', body: data ? JSON.stringify(data) : undefined });
  const put = <T = any>(url: string, data?: any) => 
    request<T>(url, { method: 'PUT', body: data ? JSON.stringify(data) : undefined });
  const del = <T = any>(url: string) => request<T>(url, { method: 'DELETE' });

  return { get, post, put, delete: del, request };
};

