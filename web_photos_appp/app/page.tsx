import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { Layout } from "@/components/layout/layout";
import { GalleryDashboard } from "@/components/gallery/gallery-dashboard";
import { getMyData } from '@/lib/auth.service';
import { getInitialPhotos } from '@/lib/api'; 

export default async function Home() {
  const cookieStore = await cookies();
  const token = cookieStore.get('access_token');

  if (!token) {
    redirect('/auth/login');
  }

  const [user, initialPhotos] = await Promise.all([
    getMyData(token.value),
    getInitialPhotos()
  ]);

  if (!user) {
    redirect('/auth/login');
  }

  return (
    <Layout>
      <GalleryDashboard user={user} initialPhotos={initialPhotos} token={token.value} />
    </Layout>
  );
}