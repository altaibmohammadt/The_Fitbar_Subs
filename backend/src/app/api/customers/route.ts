export const dynamic = "force-dynamic";
import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllCustomers,
  getAllCustomersWithSubscriptions, 
  getCustomerByPhone,
  getCustomerWithSubscriptionByPhone,
  createCustomer, 
  updateCustomer, 
  deleteCustomer,
  getPackageById
} from '@/lib/models';
import { query } from '@/lib/database';
import { requireAuth, requireAdmin } from '@/lib/middleware';
import { CustomerForm, ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;
    
    const customers = await getAllCustomersWithSubscriptions(search);
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: customers
    });

  } catch (error) {
    console.error('Get customers error:', error);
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
    const { name, phone, packageId } = body;

    if (!name || !phone) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Name and phone are required' },
        { status: 400 }
      );
    }

    // Validate phone number (exactly 10 digits)
    if (!/^\d{10}$/.test(phone)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Phone number must be exactly 10 digits' },
        { status: 400 }
      );
    }

    // Check if customer already exists
    const existingCustomer = await getCustomerByPhone(phone);
    if (existingCustomer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer with this phone already exists' },
        { status: 409 }
      );
    }

    // Create customer
    const customer = await createCustomer({ name, phone });
    
    // If packageId is provided, create subscription
    if (packageId) {
      try {
        const packageData = await getPackageById(packageId);
        if (packageData) {
          await query(
            `INSERT INTO subscriptions (customer_id, package_id, remaining_meals, remaining_salads, active) 
             VALUES ($1, $2, $3, $4, true)`,
            [customer.id, packageId, packageData.meals_count, packageData.salads_count]
          );
        }
      } catch (pkgError) {
        console.error('Error creating subscription:', pkgError);
        // Customer is still created, just subscription failed
      }
    }
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: customer,
      message: packageId ? 'Customer created with subscription' : 'Customer created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Create customer error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

