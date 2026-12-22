import { NextResponse } from 'next/server';
import { verifyToken, getTokenFromRequest } from './auth';
import { ApiResponse, AuthUser } from '@/types';

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

export const authenticate = async (request: AuthenticatedRequest): Promise<AuthUser | null> => {
  const token = getTokenFromRequest(request);
  if (!token) {
    return null;
  }
  
  const user = verifyToken(token);
  return user;
};

export const requireAuth = async (request: AuthenticatedRequest): Promise<AuthUser> => {
  const user = await authenticate(request);
  if (!user) {
    throw new Error('Unauthorized');
  }
  return user;
};

export const requireRole = async (request: AuthenticatedRequest, role: 'admin' | 'staff' | 'user'): Promise<AuthUser> => {
  const user = await requireAuth(request);
  if (user.role !== role) {
    throw new Error('Forbidden');
  }
  return user;
};

export const requireAdmin = async (request: AuthenticatedRequest): Promise<AuthUser> => {
  return requireRole(request, 'admin');
};

export const handleAuthError = (error: unknown): NextResponse<ApiResponse> | null => {
  if (error instanceof Error && error.message === 'Unauthorized') {
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Unauthorized' },
      { status: 401 }
    );
  }
  if (error instanceof Error && error.message === 'Forbidden') {
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Forbidden' },
      { status: 403 }
    );
  }
  return null;
};
