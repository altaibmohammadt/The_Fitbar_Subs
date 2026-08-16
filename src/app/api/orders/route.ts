import { NextRequest, NextResponse } from 'next/server';
import { 
  getAllOrders, 
  createOrder, 
  getCustomerByPhone, 
  getUserByUsername,
  getAllUsers
} from '@/lib/models';
import { requireAuth } from '@/lib/middleware';
import { OrderForm, ApiResponse } from '@/types';

export async function GET(request: NextRequest) {
  try {
    await requireAuth(request);
    
    const { searchParams } = new URL(request.url);
    const customer_phone = searchParams.get('customer_phone');
    const user_id = searchParams.get('user_id');
    const date_from = searchParams.get('date_from');
    const date_to = searchParams.get('date_to');
    
    const filters: any = {};
    if (customer_phone) filters.customer_phone = customer_phone;
    if (user_id) filters.user_id = user_id;
    if (date_from) filters.date_from = date_from;
    if (date_to) filters.date_to = date_to;
    
    const orders = await getAllOrders(Object.keys(filters).length > 0 ? filters : undefined);
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: orders
    });

  } catch (error) {
    console.error('Get orders error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await requireAuth(request);
    
    const body: OrderForm = await request.json();
    const { customerPhone, itemType } = body;

    if (!customerPhone || !itemType) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer phone and item type are required' },
        { status: 400 }
      );
    }

    if (!['meal', 'salad'].includes(itemType)) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Item type must be meal or salad' },
        { status: 400 }
      );
    }

    // Find customer
    const customer = await getCustomerByPhone(customerPhone);
    if (!customer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    const order = await createOrder({
      customer_id: customer.id,
      user_id: user.id,
      item_type: itemType
    });
    
    return NextResponse.json<ApiResponse>({
      success: true,
      data: order,
      message: 'Order recorded successfully'
    }, { status: 201 });

  } catch (error: any) {
    console.error('Create order error:', error);
    
    // Handle specific validation errors
    if (error.message === 'Customer does not have an active subscription') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer does not have an active subscription' },
        { status: 400 }
      );
    }
    
    if (error.message === 'Subscription has expired') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Subscription has expired. Please contact the administrator.' },
        { status: 400 }
      );
    }
    
    if (error.message === 'Order taking is disabled for this customer') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Order taking is disabled for this customer' },
        { status: 400 }
      );
    }
    
    if (error.message === 'No meals remaining for this customer') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'No meals remaining for this customer' },
        { status: 400 }
      );
    }
    
    if (error.message === 'No salads remaining for this customer') {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'No salads remaining for this customer' },
        { status: 400 }
      );
    }
    
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

