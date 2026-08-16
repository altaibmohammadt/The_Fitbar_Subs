export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from 'next/server';
import { 
  createUser,
  getUserByUsername,
  getAllUsers,
  deleteUser,
  updateUser
} from '@/lib/models';
import { requireAuth, requireAdmin } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await requireAdmin(request);
    
    const users = await getAllUsers();
    
    // Remove passwords from response
    const safeUsers = users.map(({ password, ...user }) => user);
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: safeUsers
    });

  } catch (error) {
    console.error('Get users error:', error);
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

    const user = await createUser({ name, username, password, role: role as 'admin' | 'staff' | 'user' });
    
    // Remove password from response
    const { password: _, ...safeUser } = user;
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: safeUser,
      message: 'User created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Create user error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

