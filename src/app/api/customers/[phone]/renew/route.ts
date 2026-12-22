import { NextRequest, NextResponse } from 'next/server';
import { getCustomerByPhone, renewSubscription } from '@/lib/models';
import { requireAdmin, handleAuthError } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest, { params }: { params: { phone: string } }) {
  try {
    await requireAdmin(request);

    const { phone } = params;
    const customer = await getCustomerByPhone(phone);

    if (!customer) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer not found' },
        { status: 404 }
      );
    }

    const subscription = await renewSubscription(customer.id);

    if (!subscription) {
      return NextResponse.json<ApiResponse>(
        { success: false, error: 'Customer does not have an active subscription' },
        { status: 404 }
      );
    }

    return NextResponse.json<ApiResponse>({
      success: true,
      data: subscription,
      message: 'Subscription renewed successfully',
    });
  } catch (error) {
    const authRes = handleAuthError(error);
    if (authRes) return authRes;
    console.error('Renew subscription error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
