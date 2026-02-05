import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const FASTAPI_URL = 'http://127.0.0.1:8000'; 

export async function GET(request: Request) {
  try {
    const token = (await cookies()).get('access_token')?.value;
    if (!token) return NextResponse.json([], { status: 401 });

    const { searchParams } = new URL(request.url);
    
    const skip = searchParams.get('skip') || '0';
    const limit = searchParams.get('limit') || '20';
    const search = searchParams.get('search');
    const sortOrder = searchParams.get('sort_order');

    const backendUrl = new URL(`${FASTAPI_URL}/photos/`);
    
    backendUrl.searchParams.append('skip', skip);
    backendUrl.searchParams.append('limit', limit);

    if (search) backendUrl.searchParams.append('search', search);
    if (sortOrder) backendUrl.searchParams.append('sort_order', sortOrder);
    
    console.log("Proxying request to Backend:", backendUrl.toString());

    const res = await fetch(backendUrl.toString(), {
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      cache: 'no-store' 
    });

    if (!res.ok) {
      const errorText = await res.text(); 
      console.error('Backend error:', res.status, errorText);
      throw new Error(`Błąd pobierania zdjęć z backendu: ${res.status}`);
    }

    const photos = await res.json();
    return NextResponse.json(photos);

  } catch (error) {
    console.error("Photo fetch error:", error);
    return NextResponse.json([], { status: 500 });
  }
}