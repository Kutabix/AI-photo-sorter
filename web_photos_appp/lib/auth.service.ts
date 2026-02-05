import { User } from '@/lib/types'; 
import { cache } from 'react';

const FASTAPI_URL = process.env.FASTAPI_URL || 'http://127.0.0.1:8000';

export async function loginUser(username: string, password: string): Promise<string> {
  const formData = new URLSearchParams();
  formData.append('username', username);
  formData.append('password', password);

  const res = await fetch(`${FASTAPI_URL}/token`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: formData.toString(),
  });

  const data = await res.json();

  if (!res.ok) {
    throw new Error(data.detail || 'error');
  }

  const token = data.access_token;
  if (!token) {
    throw new Error('err');
  }
  
  return token;
}

export const getMyData = cache(async (token: string): Promise<User | null> => {
  try {
    const res = await fetch(`${FASTAPI_URL}/users/me`, {
      headers: { 'Authorization': `Bearer ${token}` },
      cache: 'no-store', 
    });
    if (!res.ok) return null;
    
    const user: User = await res.json();
    return user;
  } catch (error) {
    return null;
  }
});