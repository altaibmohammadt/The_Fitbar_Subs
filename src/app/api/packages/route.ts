import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllPackages, 
  createPackage 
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

    if (!name || meals_count === undefined || salads_count === undefined) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Name, meals_count, and salads_count are required' },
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

