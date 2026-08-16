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

    const API_URL = process.env.NEXT_PUBLIC_API_URL || '';

    try {
      // Remove leading slash if both API_URL has trailing and url has leading, or ensure one slash.
      // Easiest is to ensure API_URL doesn't end in slash and url starts with one, or just join carefully.
      // Assuming url starts with / (like /api/auth/login)
      const fullUrl = `${API_URL}${url}`;

      const response = await fetch(fullUrl, {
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

