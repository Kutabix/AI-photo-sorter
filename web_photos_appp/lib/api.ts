import { cookies } from 'next/headers';

const FASTAPI_URL = 'http://127.0.0.1:8000';

export async function getInitialPhotos() {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get('access_token')?.value;

    if (!token) {
        console.log("[SERVER API] Brak tokena");
        return [];
    }

    const url = `${FASTAPI_URL}/photos/?skip=0&limit=20&sort_by=uploaded_at&sort_order=desc`;

    const res = await fetch(url, {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
      cache: 'no-store', 
    });

    if (!res.ok) {
        console.error(`[SERVER API] Błąd: ${res.status}`);
        return [];
    }

    const data = await res.json();

    return data.map((p: any) => ({
        ...p,
        tags: p.tags || [],
        uploadedAt: p.uploadedAt || new Date().toISOString(),
        taken_at: p.taken_at || p.uploadedAt 
    }));

  } catch (error) {
    console.error("[SERVER API] Exception:", error);
    return [];
  }
}

export async function getFavoritePhotos(token: string) {
    const res = await fetch(`${FASTAPI_URL}/photos/?skip=0&limit=20&sort_by=uploaded_at&sort_order=desc&only_favorites=true`, {
      headers: { 'Authorization': `Bearer ${token}` },
      cache: 'no-store',
    });
    if (!res.ok) return [];
    const data = await res.json();
    return data;
}