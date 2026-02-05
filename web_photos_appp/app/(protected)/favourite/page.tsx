import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { Layout } from "@/components/layout" 
import { getFavoritePhotos } from '@/lib/api'
import { FavoritesGrid } from '@/components/gallery/favorites-grid'

export const metadata = {
  title: 'Favorites | Photos App',
}

export default async function FavoritesPage() {
  const cookieStore = await cookies()
  const token = cookieStore.get('access_token')

  if (!token) {
    redirect('/auth/login')
  }

  const initialPhotos = await getFavoritePhotos(token.value)

  return (
    <Layout>
       <FavoritesGrid initialPhotos={initialPhotos} token={token.value} />
    </Layout>
  )
}