import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { LoginForm } from '@/components/auth/LoginForm'; 
import { getMyData } from '@/lib/auth.service';

export default async function LoginPage() {

  const token = (await cookies()).get('access_token');
  if (token) {
    const user = await getMyData(token.value);

    if (user) {
      redirect('/');
    }
  }

  return (
    <LoginForm />
  );
}