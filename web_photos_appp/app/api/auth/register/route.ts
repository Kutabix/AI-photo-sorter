import { NextResponse } from 'next/server';

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { email, username, password } = body;

    if (!email || !username || !password) {
      return NextResponse.json({ 
        success: false, 
        message: 'no data provided' 
    }, { 
        status: 400 
    });
    }

    const apiRes = await fetch(`${FASTAPI_URL}/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ email, username, password }),
    });

    const data = await apiRes.json();

    if (!apiRes.ok) {
      throw new Error(data.detail || 'server error');
    }

    const token = data.access_token;
    if (!token) {
      throw new Error('token not returned');
    }

    const response = NextResponse.json({ success: true, message: 'sign up successful' });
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
        status: 400 
    } 
    );
  }
}