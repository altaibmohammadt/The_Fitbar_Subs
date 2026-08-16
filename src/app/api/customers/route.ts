import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllCustomers,
  getAllCustomersWithSubscriptions, 
  getCustomerByPhone,
  getCustomerWithSubscriptionByPhone,
  createCustomer,
  createSubscription,
  getPackageById,
  autoBlockExpiredSubscriptions,
  updateCustomer, 
  deleteCustomer 
} from '@/lib/models';
import { requireAuth, requireAdmin } from '@/lib/middleware';
import { CustomerForm, ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || undefined;

    // Self-healing: explicitly block expired subscriptions (idempotent, non-destructive).
    await autoBlockExpiredSubscriptions();
    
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
    
    const body: CustomerForm = await request.json();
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

    // Validate the selected package so the subscription can be created
    let subscription = null;
    if (packageId) {
      const pkg = await getPackageById(packageId);
      if (!pkg) {
        return NextResponse.json<ApiResponse>(
          { success: false, error: 'Package not found' },
          { status: 400 }
        );
      }
    }

    const customer = await createCustomer({ name, phone });

    // Apply the selected package as the customer's subscription (sets end_date + counts)
    if (packageId) {
      subscription = await createSubscription({ customer_id: customer.id, package_id: packageId });
    }
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: { customer, subscription },
      message: subscription ? 'Customer and subscription created successfully' : 'Customer created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Create customer error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

