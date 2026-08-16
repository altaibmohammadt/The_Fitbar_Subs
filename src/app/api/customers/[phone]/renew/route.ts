import { NextRequest, NextResponse } from 'next/server';
import { renewSubscription } from '@/lib/models';
import { requireAdmin } from '@/lib/middleware';
import { ApiResponse } from '@/types';

export async function POST(request: NextRequest, { params }: { params: { phone: string } }) {
  try {
    await requireAdmin(request);

    const { phone } = params;
    const subscription = await renewSubscription(phone);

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
    console.error('Renew subscription error:', error);
    return NextResponse.json<ApiResponse>(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
