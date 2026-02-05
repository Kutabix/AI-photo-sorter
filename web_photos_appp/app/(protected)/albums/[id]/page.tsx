import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import AlbumView from "./album-view" 

async function getAlbum(id: string) {
  const cookieStore = await cookies()
  const token = cookieStore.get("access_token")?.value

  if (!token) {
    return null 
  }

  const res = await fetch(`http://localhost:8000/albums/${id}`, {
    headers: {
      "Authorization": `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    cache: "no-store", 
  })

  if (!res.ok) {
    if (res.status === 401) return null
    throw new Error("Failed to fetch album")
  }
  return res.json()
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const cookieStore = await cookies()
  const token = cookieStore.get("access_token")?.value

  if (!token) {
    redirect("/login") 
  }

  try {
    const albumData = await getAlbum(id)

    if (!albumData) {
      return <div className="p-10 text-center">Album not found or access denied.</div>
    }

    return <AlbumView initialData={albumData} token={token} />

  } catch (error) {

    console.log(error)
    return <div className="p-10 text-center text-red-500">Error loading album.</div>
  }
}