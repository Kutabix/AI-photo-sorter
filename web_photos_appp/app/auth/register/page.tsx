import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { RegisterForm } from '@/components/auth/RegisterForm'; 
import { getMyData } from '@/lib/auth.service'; 

export default async function RegisterPage() {
  
  const token = (await cookies()).get('access_token');

  if (token) {
    const user = await getMyData(token.value);
    if (user) {
      redirect('/');
    }
  }

  return (
    <RegisterForm />
  );
}