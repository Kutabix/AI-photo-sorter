import { NextResponse } from 'next/server';

export async function POST() {
  try {
    const response = NextResponse.json({ 
      success: true, 
      message: 'logout successful' 
    });

    response.cookies.set('access_token', '', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      path: '/',
      maxAge: 0, 
    });

    return response;

  } catch (error) {
    return NextResponse.json({ 
        success: false, 
        message: 'error' 
    }, { 
        status: 500 
    });
  }
}