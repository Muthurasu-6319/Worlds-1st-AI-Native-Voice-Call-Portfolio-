import { NextResponse } from 'next/server';

const DEFAULT_ADMIN_EMAIL = 'muthurasu6319@gmail.com';
const DEFAULT_ADMIN_PASSWORD = 'Muthu@6319';

export async function POST(req: Request) {
  try {
    const { email, password } = await req.json();

    const adminEmail = process.env.ADMIN_EMAIL ?? DEFAULT_ADMIN_EMAIL;
    const adminPassword = process.env.ADMIN_PASSWORD ?? DEFAULT_ADMIN_PASSWORD;

    if (email !== adminEmail || password !== adminPassword) {
      return NextResponse.json(
        { error: 'Invalid credentials' },
        { status: 401 },
      );
    }

    const res = NextResponse.json({ success: true });

    res.cookies.set('admin_session', 'true', {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production',
      path: '/',
      maxAge: 60 * 60 * 4, // 4 hours
    });

    return res;
  } catch (error) {
    console.error('[ADMIN_LOGIN_ERROR]', error);
    return NextResponse.json(
      { error: 'Failed to login' },
      { status: 500 },
    );
  }
}

