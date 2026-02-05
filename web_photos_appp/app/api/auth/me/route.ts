import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { getMyData } from '@/lib/auth.service';

export async function GET() {
  try {
    const token = (await cookies()).get('access_token')?.value;
    if (!token) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    const user = await getMyData(token);
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 });
    }

    return NextResponse.json({ user });

  } catch (error) {
    return NextResponse.json(
      { user: null, message: 'Internal server error' }, 
      { status: 500 }
    );
  }
}