import { NextResponse } from 'next/server';
import { readPublicCMS } from '@/lib/cms';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const data = await readPublicCMS();
    return NextResponse.json(data);
  } catch (error) {
    console.error('[CMS_PUBLIC_GET_ERROR]', error);
    return NextResponse.json(
      { error: 'Failed to load CMS data' },
      { status: 500 },
    );
  }
}

