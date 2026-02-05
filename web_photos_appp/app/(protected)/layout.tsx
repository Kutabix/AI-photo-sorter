import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { getMyData } from '@/lib/auth.service';
import type { User } from '@/lib/types';

export default async function ProtectedLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const token = (await cookies()).get('access_token');
  if (!token) {
    redirect('/auth/login');
  }

  const user = await getMyData(token.value);
  if (!user) {
    redirect('/auth/login');
  }
  
  return (
    <> 
      {children}
    </>
  );
}