import { NextRequest, NextResponse } from 'next/server';
import { getUserById, getUserByUsername, updateUser, deleteUser, countAdmins } from '@/lib/models';
import { requireAdmin, handleAuthError } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await requireAdmin(request);

    const id = params.id;
    if (!id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    const existingUser = await getUserById(id);
    if (!existingUser) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, username, password, role } = body;

    const updates: {
      name?: string;
      username?: string;
      password?: string;
      role?: 'admin' | 'staff' | 'user';
    } = {};

    if (name !== undefined) {
      const trimmedName = String(name).trim();
      if (!trimmedName) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Name cannot be empty' },
          { status: 400 }
        );
      }
      updates.name = trimmedName;
    }

    if (username !== undefined) {
      const trimmedUsername = String(username).trim();
      if (!trimmedUsername) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Username cannot be empty' },
          { status: 400 }
        );
      }
      if (trimmedUsername !== existingUser.username) {
        const duplicate = await getUserByUsername(trimmedUsername);
        if (duplicate && duplicate.id !== id) {
          return NextResponse.json<ApiResponse>(
            { success: false, error: 'Username already exists' },
            { status: 409 }
          );
        }
      }
      updates.username = trimmedUsername;
    }

    if (role !== undefined) {
      if (!['admin', 'staff', 'user'].includes(role)) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Role must be admin, staff, or user' },
          { status: 400 }
        );
      }

      if (existingUser.role === 'admin' && role !== 'admin') {
        if (currentUser.id === id) {
          return NextResponse.json<ApiResponse>(
            { success: false, error: 'You cannot remove admin role from your own account' },
            { status: 400 }
          );
        }
        const adminCount = await countAdmins();
        if (adminCount <= 1) {
          return NextResponse.json<ApiResponse>(
            { success: false, error: 'Cannot remove admin role from the last admin account' },
            { status: 400 }
          );
        }
      }

      updates.role = role as 'admin' | 'staff' | 'user';
    }

    if (password !== undefined && password !== '') {
      if (typeof password !== 'string' || password.length < 6) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Password must be at least 6 characters' },
          { status: 400 }
        );
      }
      updates.password = password;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'No fields provided to update' },
        { status: 400 }
      );
    }

    const updatedUser = await updateUser(id, updates);

    return NextResponse.json<ApiResponse>({
      success: true,
      data: {
        id: updatedUser.id,
        name: updatedUser.name,
        username: updatedUser.username,
        role: updatedUser.role,
        created_at: updatedUser.created_at,
      },
      message: 'User updated successfully',
    });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Update user error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const currentUser = await requireAdmin(request);

    const id = params.id;

    if (!id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    if (currentUser.id === id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'You cannot delete your own account' },
        { status: 400 }
      );
    }

    // Check if user exists
    const existingUser = await getUserById(id);
    if (!existingUser) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
    }

    if (existingUser.role === 'admin') {
      const adminCount = await countAdmins();
      if (adminCount <= 1) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Cannot delete the last admin account' },
          { status: 400 }
        );
      }
    }

    const deleted = await deleteUser(id);

    if (!deleted) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to delete user' },
        { status: 500 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'User deleted successfully',
    });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Delete user error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
