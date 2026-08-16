export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllPackages, 
  createPackage, 
  updatePackage, 
  deletePackage,
  getPackageById 
} from '@/lib/models';
import { requireAuth, requireAdmin } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    
    const packages = await getAllPackages();
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: packages
    });

  } catch (error) {
    console.error('Get packages error:', error);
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
    const { name, meals_count, salads_count } = body;

    if (!name) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Package name is required' },
        { status: 400 }
      );
    }

    if (meals_count === undefined || meals_count === null || salads_count === undefined || salads_count === null) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'meals_count and salads_count are required' },
        { status: 400 }
      );
    }

    if (meals_count < 0 || salads_count < 0) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Meals count and salads count must be non-negative' },
        { status: 400 }
      );
    }

    const packageData = await createPackage({ 
      name, 
      meals_count: parseInt(meals_count), 
      salads_count: parseInt(salads_count) 
    });
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: packageData,
      message: 'Package created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Create package error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  try {
    await requireAdmin(request);
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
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

export async function DELETE(request: NextRequest) {
  try {
    await requireAdmin(request);
    
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    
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

