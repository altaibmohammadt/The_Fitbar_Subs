export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from 'next/server';
import { 
  getUserById,
  deleteUser
} from '@/lib/models';
import { requireAuth, requireAdmin } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    await requireAdmin(request);
    
    const id = params.id;
    
    if (!id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User ID is required' },
        { status: 400 }
      );
    }

    const userData = await getUserById(id);
    if (!userData) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'User not found' },
        { status: 404 }
      );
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
      message: 'User deleted successfully'
    });

  } catch (error) {
    console.error('Delete user error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

