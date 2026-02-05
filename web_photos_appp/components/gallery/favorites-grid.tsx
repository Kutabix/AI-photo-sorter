"use client"

import { Heart, ArrowLeft } from "lucide-react"
import { Button } from "@/components/ui/button"
import Link from "next/link"
import { useState } from "react"
import { Photo } from "@/lib/types"
import { PhotoCard } from "@/components/gallery/photo-card"

interface FavoritesViewProps {
  initialPhotos: Photo[]
  token: string
}

export function FavoritesGrid({ initialPhotos, token }: FavoritesViewProps) {
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos)

  const handleToggleFavorite = async (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))

    try {
      await fetch(`http://localhost:8000/photos/${photoId}/favorite`, {
        method: "POST",
        headers: { Authorization: `Bearer ${token}` },
      })
    } catch (error) {
      console.error("Error updating favorite", error)
    }
  }

  return (
      <div className="h-full flex flex-col bg-background">
        <div className="border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-4 flex-shrink-0 sticky top-0 z-10">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-4">
              <Link href="/">
                <Button variant="ghost" size="icon" title="Back to Gallery">
                  <ArrowLeft className="h-5 w-5 text-muted-foreground" />
                </Button>
              </Link>
              
              <div>
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold text-foreground">Favorites</h1>
                </div>
                <p className="text-sm text-muted-foreground mt-1">
                  {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
          
          {photos.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-[60vh] text-center animate-in fade-in zoom-in-95 duration-500">

              <h2 className="text-2xl font-semibold tracking-tight">
                No favorites yet
              </h2>
              <p className="text-muted-foreground mt-2 max-w-sm">
                Mark photos with a heart to keep them here.
              </p>
              
              <div className="mt-8">
                  <Link href="/">
                      <Button variant="outline">
                          Back to Gallery
                      </Button>
                  </Link>
              </div>
            </div>
          ) : (
        <div className="grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
              {photos.map((photo, index) => (
                <div key={photo.id}> 
                    <PhotoCard
                      photo={photo}
                      token={token}
                      viewMode="grid"
                      priority={index < 4}
                      onToggleFavorite={handleToggleFavorite}
                      onClick={() => {}} 
                    />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
  )
}