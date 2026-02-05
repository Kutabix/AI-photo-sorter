"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link" 
import { ArrowLeft, MoreHorizontal } from "lucide-react"
import { Button } from "@/components/ui/button"
import { GroupedPhotoGrid } from "@/components/gallery/grouped-photo-grid"
import { Layout } from "@/components/layout"

interface Photo {
  id: string
  url: string
  taken_at?: string
  uploaded_at?: string
  ai_tags?: string[]
}

interface AlbumData {
  id: string
  title: string
  photos: Photo[]
}

interface AlbumViewProps {
  initialData: AlbumData
  token: string
}

export default function AlbumView({ initialData, token }: AlbumViewProps) {
  const router = useRouter()
  const [albumData, setAlbumData] = useState<AlbumData>(initialData)

  const handleRemoveFromAlbum = async (photoId: string) => {

    try {

      setAlbumData((prev) => ({
        ...prev,
        photos: prev.photos.filter((p) => p.id !== photoId)
      }))
    } catch (error) {
      console.error("Failed to remove photo", error)
    }
  }

  return (
    <Layout>
        
        <div className="flex flex-col min-h-screen bg-background">
        
        <div className="sticky top-0 z-20 border-b border-border bg-card/95 backdrop-blur supports-[backdrop-filter]:bg-card/60 px-4 sm:px-6 lg:px-8 py-3">
            <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
                <Link href="/albums">
                <Button variant="ghost" size="icon" className="-ml-2">
                    <ArrowLeft className="h-5 w-5" />
                </Button>
                </Link>
                
                <div>
                <h1 className="text-lg sm:text-xl font-bold leading-tight">
                    {albumData.title}
                </h1>
                <p className="text-xs text-muted-foreground">
                    {albumData.photos.length} photos
                </p>
                </div>
            </div>

            <Button variant="ghost" size="icon">
                <MoreHorizontal className="h-5 w-5" />
            </Button>
            </div>
        </div>

        <div className="flex-1 p-4 sm:px-6 lg:px-8">
            {albumData.photos.length > 0 ? (
                <GroupedPhotoGrid 
                photos={albumData.photos as any} 
                token={token}
                // onDelete={handleRemoveFromAlbum} 
                />
            ) : (
                <div className="text-center py-20">
                <div className="bg-muted/30 w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-4">
                <div className="text-4xl">📂</div>
                </div>
                <h3 className="text-lg font-medium">This album is empty</h3>
                <p className="text-muted-foreground mt-1">Add photos to simplify organization.</p>
            </div>
            )}
        </div>
        </div>
    </Layout>
  )
}