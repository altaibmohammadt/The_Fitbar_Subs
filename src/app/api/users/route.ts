import { NextRequest, NextResponse } from 'next/server';
import { getUsers, createUser, getUserByUsername } from '@/lib/models';
import { requireAdmin, handleAuthError } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    
    const users = await getUsers();
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: users.map((user: any) => ({
        id: user.id,
        name: user.name,
        username: user.username,
        role: user.role,
        created_at: user.created_at
      }))
    });

  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Error in users API:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireAdmin(request);
    
    const body = await request.json();
    const { name, username, password, role } = body;

    // Validate required fields
    if (!name || !username || !password || !role) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Name, username, password, and role are required' },
        { status: 400 }
      );
    }

    // Validate role
    if (!['admin', 'staff', 'user'].includes(role)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Role must be admin, staff, or user' },
        { status: 400 }
      );
    }

    // Check if username already exists
    const existingUser = await getUserByUsername(username);
    if (existingUser) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Username already exists' },
        { status: 409 }
      );
    }

    // Create user
    const newUser = await createUser({
      name,
      username,
      password,
      role: role as 'admin' | 'staff' | 'user'
    });

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        id: newUser.id,
        name: newUser.name,
        username: newUser.username,
        role: newUser.role,
        created_at: newUser.created_at
      },
      message: 'User created successfully'
    }, { status: 201 });

  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Error creating user:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
