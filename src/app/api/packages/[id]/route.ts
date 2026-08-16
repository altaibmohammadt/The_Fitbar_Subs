import { NextRequest, NextResponse } from 'next/server';
import { 
  getPackageById, 
  updatePackage, 
  deletePackage 
} from '@/lib/models';
import { requireAdmin } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin(request);
    
    const id = params.id;
    
    if (!id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Package ID is required' },
        { status: 400 }
      );
    }

    // Check if package exists
    const existingPackage = await getPackageById(id);
    if (!existingPackage) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Package not found' },
        { status: 404 }
      );
    }

    const body = await request.json();
    const { name, meals_count, salads_count } = body;

    const updates: any = {};
    if (name) updates.name = name;
    if (meals_count !== undefined) updates.meals_count = parseInt(meals_count);
    if (salads_count !== undefined) updates.salads_count = parseInt(salads_count);

    if (Object.keys(updates).length === 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'No fields to update' },
        { status: 400 }
      );
    }

    const updatedPackage = await updatePackage(id, updates);
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: updatedPackage,
      message: 'Package updated successfully'
    });

  } catch (error) {
    console.error('Update package error:', error);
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
    await requireAdmin(request);
    
    const id = params.id;
    
    if (!id) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Package ID is required' },
        { status: 400 }
      );
    }

    const packageData = await getPackageById(id);
    if (!packageData) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Package not found' },
        { status: 404 }
      );
    }

    const deleted = await deletePackage(id);
    
    if (!deleted) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to delete package' },
        { status: 500 }
      );
    }
    
    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Package deleted successfully'
    });

  } catch (error) {
    console.error('Delete package error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

