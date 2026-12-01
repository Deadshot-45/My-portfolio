import { NextResponse } from 'next/server';
import { getPortfolioData } from '@/lib/portfolioDataServer';

export const dynamic = 'force-dynamic';

export async function GET() {
  const data = await getPortfolioData();
  return NextResponse.json({
    success: true,
    data,
  });
}
