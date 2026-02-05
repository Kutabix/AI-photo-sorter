"use client"

import { X, Heart, Download, Info, ChevronLeft, ChevronRight } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { useState, useEffect } from "react"
import { TagEditorModal } from "./tag-editor-modal"
import { ManageCollectionsModal, SimpleAlbum } from "./manage-collections-modal"
import { Photo } from "@/lib/types"

interface ExtendedPhoto extends Photo {
  ai_tags?: string[];
  albums?: { id: string; title: string }[]; 
  city?: string | null;
  country?: string | null;
}

interface PhotoPreviewModalProps {
  photo: ExtendedPhoto
  isOpen: boolean
  onClose: () => void
  onToggleFavorite: () => void
  isFavorite: boolean
  onUpdateTags?: (tags: string[]) => void
  onMoveToCollection?: (collection: string) => void
  onDelete?: () => void
  allPhotos?: ExtendedPhoto[]
  currentIndex?: number
  onPhotoChange?: (photo: ExtendedPhoto) => void
  token?: string; 
}

export function PhotoPreviewModal({
  photo,
  isOpen,
  onClose,
  onToggleFavorite,
  isFavorite,
  onUpdateTags,
  onMoveToCollection, 
  onDelete,
  allPhotos = [],
  currentIndex = 0,
  onPhotoChange,
  token
}: PhotoPreviewModalProps) {
  const [showDetails, setShowDetails] = useState(false)
  const [showTagEditor, setShowTagEditor] = useState(false)
  
  const [showManageCollections, setShowManageCollections] = useState(false)
  const [availableAlbums, setAvailableAlbums] = useState<SimpleAlbum[]>([])
  const [isLoadingAlbums, setIsLoadingAlbums] = useState(false)

  const [currentTags, setCurrentTags] = useState<string[]>(
    photo.tags || photo.ai_tags || []
  )
  
  const [slideDirection, setSlideDirection] = useState<"left" | "right">("right")
  const [isTransitioning, setIsTransitioning] = useState(false)

  useEffect(() => {
     setCurrentTags(photo.tags || photo.ai_tags || [])
  }, [photo])

  useEffect(() => {
    console.log("test", token)
    if (showManageCollections && token) {
      const fetchAlbums = async () => {
        try {
          setIsLoadingAlbums(true)
          const res = await fetch("http://127.0.0.1:8000/albums/", { 
            headers: {
              Authorization: `Bearer ${token}`
            }
          })
          if (res.ok) {
            const data = await res.json()
            console.log("dane boze: ")
            setAvailableAlbums(data) 
          }
        } catch (error) {
          console.error("Failed to fetch albums", error)
        } finally {
          setIsLoadingAlbums(false)
        }
      }
      fetchAlbums()
    }
  }, [showManageCollections, token])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "ArrowLeft") handlePreviousPhoto()
      if (e.key === "ArrowRight") handleNextPhoto()
      if (e.key === "Escape") onClose()
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isOpen, currentIndex, allPhotos.length])

  const canGoPrevious = currentIndex > 0
  const canGoNext = currentIndex < allPhotos.length - 1

  const handlePreviousPhoto = () => {
    if (!canGoPrevious || isTransitioning) return
    setIsTransitioning(true)
    setSlideDirection("left")
    setTimeout(() => {
      const previousPhoto = allPhotos[currentIndex - 1]
      onPhotoChange?.(previousPhoto)
      setCurrentTags(previousPhoto.tags || previousPhoto.ai_tags || [])
      setIsTransitioning(false)
    }, 150)
  }

  const handleNextPhoto = () => {
    if (!canGoNext || isTransitioning) return
    setIsTransitioning(true)
    setSlideDirection("right")
    setTimeout(() => {
      const nextPhoto = allPhotos[currentIndex + 1]
      onPhotoChange?.(nextPhoto)
      setCurrentTags(nextPhoto.tags || nextPhoto.ai_tags || [])
      setIsTransitioning(false)
    }, 150)
  }

  if (!isOpen) return null

  const formattedDate = new Date(photo.uploadedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  })

  const handleTagSave = (newTags: string[]) => {
    setCurrentTags(newTags)
    onUpdateTags?.(newTags)
  }

const handleSaveCollections = async (selectedAlbumIds: string[]) => {
    if (!token) {
        console.error("Brak tokena, nie mogę zapisać!");
        return;
    }

    try {
        const res = await fetch(`http://127.0.0.1:8000/photos/${photo.id}/albums`, {
            method: "PUT", 
            headers: {
                "Content-Type": "application/json",
                "Authorization": `Bearer ${token}`
            },
            body: JSON.stringify({
                album_ids: selectedAlbumIds
            })
        });

        if (!res.ok) {
            throw new Error(`Error while saving: ${res.status}`);
        }


        if (onPhotoChange) {
            const newAlbumsList = availableAlbums.filter(a => selectedAlbumIds.includes(a.id));
            
            const updatedPhoto = {
                ...photo,
                albums: newAlbumsList
            };
            
            onPhotoChange(updatedPhoto);
        }

        setShowManageCollections(false);

    } catch (error) {
        console.error("❌ Błąd podczas zapisywania albumów:", error);
        alert("Nie udało się zapisać zmian w albumach.");
    }
};

  const handleDelete = () => {
    // Implement delete logic
  }

  const handleDownload = async () => {
    try {
      const response = await fetch(photo.url)
      const blob = await response.blob()
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      const title = photo.title || "photo";
      const fileName = title.includes('.') ? title : `${title}.jpg`
      link.download = fileName
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
    } catch (error) {
      console.error("error while downloading:", error)
    }
  }

  const getCurrentAlbumIds = () => {
      if (photo.albums) {
          return photo.albums.map(a => String(a.id));
      }
      return [];
  }

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4" onClick={onClose}>
        <div
          className="relative flex flex-col w-full max-w-4xl max-h-[90vh] bg-card rounded-lg overflow-hidden shadow-2xl"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div className="border-b border-border flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 sm:gap-0 p-4 flex-shrink-0">
            <div className="flex-1 min-w-0">
              <h2 className="font-semibold text-foreground text-base sm:text-lg truncate">{photo.title}</h2>
              <p className="text-xs text-muted-foreground mt-1">{formattedDate}</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                variant="ghost"
                size="icon"
                onClick={onToggleFavorite}
                className="text-foreground hover:text-primary h-9 w-9"
              >
                <Heart className={`h-4 w-4 ${isFavorite ? "fill-primary text-primary" : ""}`} />
              </Button>
              <Button 
                variant="ghost" 
                size="icon" 
                className="text-foreground h-9 w-9" aria-label="Download"
                onClick={handleDownload}
              >
                <Download className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setShowDetails(!showDetails)}
                className="text-foreground h-9 w-9"
                aria-label="Show details"
              >
                <Info className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon"
                onClick={onClose}
                className="text-foreground h-9 w-9"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="flex flex-col lg:flex-row flex-1 min-h-0 overflow-hidden">
            <div className="flex-1 flex items-center justify-center bg-background p-3 sm:p-4 lg:p-6 overflow-auto min-h-0 relative group">
              <img
                src={photo.url || "/placeholder.svg"}
                alt={photo.title || "Photo"}
                className={`max-h-full max-w-full object-contain rounded transition-all duration-300 ${
                  slideDirection === "right" ? "animate-slide-in-right" : "animate-slide-in-left"
                }`}
              />

              {canGoPrevious && (
                <button
                  onClick={handlePreviousPhoto}
                  disabled={isTransitioning}
                  className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full bg-black/30 hover:bg-black/50 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Previous photo"
                >
                  <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              )}

              {canGoNext && (
                <button
                  onClick={handleNextPhoto}
                  disabled={isTransitioning}
                  className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity p-2 rounded-full bg-black/30 hover:bg-black/50 text-white disabled:opacity-50 disabled:cursor-not-allowed"
                  aria-label="Next photo"
                >
                  <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
                </button>
              )}

              <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 px-3 py-1 rounded-full bg-black/30 text-white text-xs sm:text-sm">
                {currentIndex + 1} / {allPhotos.length}
              </div>
            </div>

            {showDetails && (
              <div className="w-full lg:w-64 border-t lg:border-t-0 lg:border-l border-border bg-muted p-4 overflow-y-auto max-h-48 lg:max-h-none">
                <div className="space-y-6">
                  {/* Sekcja Information */}
                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Information</p>
                    <div className="space-y-2 text-sm">
                      <div>
                        <p className="text-muted-foreground">ID</p>
                        <p className="font-mono text-xs text-foreground break-all">{photo.id}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Uploaded</p>
                        <p className="text-foreground">{formattedDate}</p>
                      </div>
                    {([photo.city, photo.country].some(Boolean)) && (
                      <div>
                        <p className="text-muted-foreground">Location</p>
                        <p className="text-foreground">
                          {[photo.city, photo.country].filter(Boolean).join(", ")}
                        </p>
                      </div>
                    )}
                    </div>
                    
                  </div>

                  <div>
                    <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Tags</p>
                    <div className="flex flex-wrap gap-2">
                      {currentTags.length > 0 ? (
                        currentTags.map((tag) => (
                          <Badge key={tag} variant="secondary" className="text-xs">
                            {tag}
                          </Badge>
                        ))
                      ) : (
                        <p className="text-xs text-muted-foreground">No tags</p>
                      )}
                    </div>
                  </div>

                  <div>
                    {onMoveToCollection && (
                        <p className="text-xs font-semibold uppercase text-muted-foreground mb-2">Actions</p>
                    )}
                      <div className="space-y-2">
                        {onUpdateTags && (
                          <Button
                            variant="outline"
                            className="w-full text-foreground bg-transparent text-xs sm:text-sm"
                            size="sm"
                            onClick={() => setShowTagEditor(true)}
                          >
                            Edit Tags
                          </Button>
                        )}
                        
                        {onMoveToCollection && (
                          <Button
                            variant="outline"
                            className="w-full text-foreground bg-transparent text-xs sm:text-sm"
                            size="sm"
                            // Zmieniamy stan otwarcia modala kolekcji
                            onClick={() => setShowManageCollections(true)}
                          >
                            Manage Collections
                          </Button>

                        )}

                        {onDelete && (
                          <Button
                            variant="destructive"
                            className="w-full text-xs sm:text-sm"
                            size="sm"
                            onClick={handleDelete}
                          >
                            Delete
                          </Button>
                        )}
                      </div>
                    </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      <TagEditorModal
        isOpen={showTagEditor}
        onClose={() => setShowTagEditor(false)}
        currentTags={currentTags}
        onSave={handleTagSave}
      />

      <ManageCollectionsModal
        isOpen={showManageCollections}
        onClose={() => setShowManageCollections(false)}
        availableAlbums={availableAlbums}
        currentAlbumIds={getCurrentAlbumIds()} 
        onSave={handleSaveCollections}
        isLoading={isLoadingAlbums}
      />

    </>
  )
}