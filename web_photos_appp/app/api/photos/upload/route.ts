import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    
    const files = formData.getAll('files') as File[];

    if (!files || files.length === 0) {
      return NextResponse.json({ error: "No files provided" }, { status: 400 });
    }

    const cookieStore = await cookies();
    const token = cookieStore.get('access_token')?.value;

    const backendFormData = new FormData();
    
    files.forEach((file) => {
        backendFormData.append('files', file); 
    });

    const res = await fetch(`${FASTAPI_URL}/photos/upload`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      body: backendFormData,
    });

    if (!res.ok) {
      const errorText = await res.text();
      console.error("FastAPI Error:", errorText);
      return NextResponse.json({ error: "Upload failed at backend" }, { status: res.status });
    }

    const data = await res.json();
    return NextResponse.json(data);

  } catch (error) {
    console.error("Upload Proxy Error:", error);
    return NextResponse.json({ error: "Internal Server Error" }, { status: 500 });
  }
}