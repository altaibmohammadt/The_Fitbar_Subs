export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from 'next/server';
import { verifyUser } from '@/lib/models';
import { generateToken } from '@/lib/auth';
import { LoginForm, ApiResponse } from '@/types';

export async function POST(request: NextRequest) {
  try {
    const body: LoginForm = await request.json();
    const { username, password } = body;

    if (!username || !password) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Username and password are required' },
        { status: 400 }
      );
    }

    const user = await verifyUser(username, password);
    
    if (!user) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Invalid credentials' },
        { status: 401 }
      );
    }

    const token = generateToken(user);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: { user, token },
      message: 'Login successful'
    });

  } catch (error) {
    console.error('Login error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

