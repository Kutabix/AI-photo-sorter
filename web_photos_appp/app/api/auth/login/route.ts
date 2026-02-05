import { NextResponse } from 'next/server';
import { loginUser } from '@/lib/auth.service'; // <-- Import

export async function POST(request: Request) {
  try {
    const { username, password } = await request.json();

    const token = await loginUser(username, password);

    const response = NextResponse.json({ success: true });
    response.cookies.set('access_token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24, 
    });
    return response;

  } catch (error: any) {
    return NextResponse.json(
      { 
        success: false, 
        message: error.message 
    },
      { 
        status: 401 
    }
    );
  }
}