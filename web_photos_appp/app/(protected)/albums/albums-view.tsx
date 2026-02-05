"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { Layout } from "@/components/layout/layout"
import { Button } from "@/components/ui/button"
import { ArrowLeft, Plus, Folder, Trash2 } from "lucide-react"
import { CreateAlbumModal } from "@/components/gallery/create-album-modal"
import { Album } from "@/lib/types"

interface AlbumsViewProps {
  initialToken: string | undefined
}

export default function AlbumsView({ initialToken }: AlbumsViewProps) {
  const [albums, setAlbums] = useState<Album[]>([])
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const token = initialToken

  const fetchAlbums = async () => {
    setIsLoading(true)
    setError(null)

    if (!token) {
      setError("No authenticated")
      setIsLoading(false)
      return
    }

    try {
      const res = await fetch("http://localhost:8000/albums/", {
        headers: { Authorization: `Bearer ${token}` },
      })
      if (!res.ok) throw new Error("Failed to fetch")
      const data = await res.json()
      setAlbums(data)
    } catch (err) {
      setError("Failed to fetch albums.")
    } finally {
      setIsLoading(false)
    }
  }

  useEffect(() => {
    fetchAlbums()
  }, [])

  const handleCreateAlbum = async (title: string, description: string) => {
    if (!token) return

    try {
      const res = await fetch("http://localhost:8000/albums/", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ title, description }), 
      })

      if (!res.ok) throw new Error("Failed to create")
      
      await fetchAlbums()
      setShowCreateModal(false)
    } catch (err) {
      alert("Error creating album")
    }
  }

  const handleDeleteAlbum = async (e: React.MouseEvent, albumId: string) => {
    e.preventDefault(); 
    e.stopPropagation();

    if (!confirm("Are you sure you want to delete this album?")) return;
    if (!token) return

    try {
      const res = await fetch(`http://localhost:8000/albums/${albumId}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      })

      if (!res.ok) throw new Error("Failed to delete")
      setAlbums((prev) => prev.filter((a) => a.id !== albumId))
    } catch (err) {
      alert("Failed to delete album.")
    }
  }

return (
    <Layout>
      <div className="h-full flex flex-col">
        <div className="sticky top-0 z-10 border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link href="/">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <h1 className="text-lg sm:text-xl font-bold">Albums</h1>
                <p className="text-xs text-muted-foreground">{albums.length} albums</p>
              </div>
            </div>
            <Button onClick={() => setShowCreateModal(true)} size="sm" className="gap-2">
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">New Album</span>
            </Button>
          </div>
        </div>

        <div className="flex-1 overflow-auto p-6 sm:p-8">
          {isLoading ? (
            <div className="text-center py-10">Ładowanie...</div>
          ) : albums.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">Brak albumów. Stwórz pierwszy!</div>
          ) : (
            <div className="grid gap-6 grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5">
              {albums.map((album) => {
                const thumbnailUrl = album.cover_photo_id && token
                  ? `http://localhost:8000/people/photo/${album.cover_photo_id}/view?token=${token}`
                  : null;

                return (
                  <Link
                    key={album.id}
                    href={`/albums/${album.id}`}
                    className="group flex flex-col gap-3 cursor-pointer"
                  >
                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-muted border border-border shadow-sm transition-all duration-300 group-hover:shadow-md group-hover:border-primary/50">
                      
                      <div className="absolute top-2 right-2 z-20 opacity-0 group-hover:opacity-100 transition-opacity">
                        <Button
                          variant="destructive"
                          size="icon"
                          className="h-8 w-8 shadow-sm"
                          onClick={(e) => handleDeleteAlbum(e, album.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      {thumbnailUrl ? (
                        <>
                          <img
                            src={thumbnailUrl}
                            alt={album.title}
                            className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          />
                          <div className="fallback-icon hidden absolute inset-0 flex items-center justify-center bg-secondary/50">
                            <Folder className="h-12 w-12 text-muted-foreground/30" />
                          </div>
                        </>
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center bg-secondary/30">
                          <Folder className="h-1/3 w-1/3 text-muted-foreground/30 group-hover:text-primary/50 transition-colors" />
                        </div>
                      )}
                      
                      <div className="absolute inset-0 ring-1 ring-inset ring-black/5 rounded-xl pointer-events-none" />
                    </div>

                    <div className="flex flex-col px-1">
                      <h2 className="text-sm sm:text-base font-semibold text-foreground truncate group-hover:text-primary transition-colors">
                        {album.title}
                      </h2>
                      <p className="text-xs text-muted-foreground">
                        {album.photo_count} photos
                      </p>
                    </div>
                  </Link>
                )
              })}
            </div>
          )}
        </div>
      </div>

      <CreateAlbumModal
        isOpen={showCreateModal}
        onClose={() => setShowCreateModal(false)}
        onCreate={handleCreateAlbum}
      />
    </Layout>
)
}