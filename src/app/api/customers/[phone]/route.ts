import { NextRequest, NextResponse } from 'next/server';
import { 
  getCustomerByPhone, 
  getCustomerWithSubscriptionByPhone,
  updateCustomerWithPackage,
  updateCustomer,
  updateSubscriptionTakingOrders,
  deleteCustomer 
} from '@/lib/models';
import { requireAuth, requireAdmin, handleAuthError } from '@/lib/middleware';
import { CustomerForm, ApiResponse } from '@/types';

export async function GET(request: NextRequest, { params }: { params: { phone: string } }) {
  try {
    await requireAuth(request);
    
    const phone = params.phone;
    
    if (!phone) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Phone parameter is required' },
        { status: 400 }
      );
    }

    const customer = await getCustomerWithSubscriptionByPhone(phone);
    
    if (!customer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: customer
    });

  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Get customer by phone error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest, { params }: { params: { phone: string } }) {
  try {
    await requireAdmin(request);
    
    const phone = params.phone;
    
    if (!phone) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Phone parameter is required' },
        { status: 400 }
      );
    }

    const body: CustomerForm & { takingOrders?: boolean } = await request.json();
    const { name, phone: newPhone, packageId, takingOrders } = body;

    // Get existing customer
    const existingCustomer = await getCustomerByPhone(phone);
    if (!existingCustomer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    // Validate new phone if provided
    if (newPhone && !/^\d{10}$/.test(newPhone)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Phone number must be exactly 10 digits' },
        { status: 400 }
      );
    }

    // Prepare customer updates
    const updates: any = {};
    if (name) updates.name = name;
    if (newPhone) updates.phone = newPhone;

    // Update customer with package change if packageId is provided
    let updatedCustomer;
    let updatedSubscription;
    
    if (packageId) {
      const result = await updateCustomerWithPackage(existingCustomer.id, updates, packageId);
      updatedCustomer = result.customer;
      updatedSubscription = result.subscription;
    } else {
      updatedCustomer = await updateCustomer(existingCustomer.id, updates);
    }
    
    // Toggle order-taking for the customer's current subscription
    if (typeof takingOrders === 'boolean') {
      updatedSubscription = await updateSubscriptionTakingOrders(existingCustomer.id, takingOrders);
    }
    
    // Prepare response data
    const responseData: any = {
      id: updatedCustomer.id,
      name: updatedCustomer.name,
      phone: updatedCustomer.phone,
      created_at: updatedCustomer.created_at
    };

    // Include subscription info if package was changed or order-taking toggled
    if (updatedSubscription) {
      responseData.subscription = {
        id: updatedSubscription.id,
        remaining_meals: updatedSubscription.remaining_meals,
        remaining_salads: updatedSubscription.remaining_salads,
        package_id: updatedSubscription.package_id,
        active: updatedSubscription.active,
        taking_orders: updatedSubscription.taking_orders === null ? null : updatedSubscription.taking_orders
      };
    }
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: responseData,
      message: packageId ? 'Customer and package updated successfully' : 'Customer updated successfully'
    });

  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Update customer error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { phone: string } }) {
  try {
    await requireAdmin(request);
    
    const phone = params.phone;
    
    if (!phone) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Phone parameter is required' },
        { status: 400 }
      );
    }

    const customer = await getCustomerByPhone(phone);
    if (!customer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    const deleted = await deleteCustomer(customer.id);
    
    if (!deleted) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Failed to delete customer' },
        { status: 500 }
      );
    }
    
    return NextResponse.json<ApiResponse>({
      success: true,
      message: 'Customer deleted successfully'
    });

  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Delete customer error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
