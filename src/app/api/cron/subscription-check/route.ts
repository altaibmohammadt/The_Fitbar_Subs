import { NextRequest, NextResponse } from 'next/server';
import { autoBlockExpiredSubscriptions } from '@/lib/models';

// Scheduled maintenance endpoint (see vercel.json crons).
// Requires the CRON_SECRET header to avoid public invocation.
export async function GET(request: NextRequest) {
  try {
    const secret = process.env.CRON_SECRET;
    if (!secret || request.headers.get('Authorization') !== `Bearer ${secret}`) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      );
    }

    const blocked = await autoBlockExpiredSubscriptions();

    return NextResponse.json({
      success: true,
      data: { blockedSubscriptions: blocked },
      message: 'Subscription maintenance completed',
    });
  } catch (error) {
    console.error('Cron subscription check error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}
