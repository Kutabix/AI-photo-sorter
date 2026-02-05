"use client"

import { useEffect, useRef, useCallback, useState } from "react"
import { PhotoCard } from "./photo-card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input" 
import { LayoutGrid, List, Loader2, RefreshCw, Search, X, ArrowUpDown } from "lucide-react"
import { User, Photo } from "@/lib/types" 
import { PhotoPreviewModal } from "./photo-preview-modal"

interface GalleryDashboardProps {
  user: User;
  initialPhotos: Photo[];
  token: string; 
  filterFavorites?: boolean;
}

type SortOption = "newest_uploaded" | "oldest_uploaded" | "newest_taken" | "oldest_taken";

export function GalleryDashboard({ user, initialPhotos, token, filterFavorites }: GalleryDashboardProps) {
  // --- STATE ---
  const [photos, setPhotos] = useState<Photo[]>(initialPhotos)
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid")
  const [isLoading, setIsLoading] = useState(false)
  const [hasMore, setHasMore] = useState(initialPhotos.length >= 20)
  const [isCleaning, setIsCleaning] = useState(false) 

  const [searchQuery, setSearchQuery] = useState("") 
  const [activeSearch, setActiveSearch] = useState("") 
  const [currentSortOption, setCurrentSortOption] = useState<SortOption>("newest_uploaded")
  const [selectedPhotoIndex, setSelectedPhotoIndex] = useState<number | null>(null)

  const LIMIT = 20
  const skipRef = useRef(initialPhotos.length) 
  const observerTarget = useRef<HTMLDivElement>(null)
  const isFirstRender = useRef(true)

  useEffect(() => {
     const ids = initialPhotos.map(p => p.id);
    }, [initialPhotos]);

  const getSortParams = (option: SortOption) => {
      switch (option) {
          case "newest_uploaded": return { sortBy: "uploaded_at", sortOrder: "desc" };
          case "oldest_uploaded": return { sortBy: "uploaded_at", sortOrder: "asc" };
          case "newest_taken":    return { sortBy: "taken_at",    sortOrder: "desc" };
          case "oldest_taken":    return { sortBy: "taken_at",    sortOrder: "asc" };
          default: return { sortBy: "uploaded_at", sortOrder: "desc" };
      }
  }

  const fetchPhotos = useCallback(async (skip: number, query: string, sortOption: SortOption) => {
    const { sortBy, sortOrder } = getSortParams(sortOption);

    const params = new URLSearchParams({
        skip: skip.toString(),
        limit: LIMIT.toString(),
        sort_order: sortOrder,
        sort_by: sortBy
    })

    if (query) params.append('search', query)
    if (filterFavorites) params.append('only_favorites', 'true');
    

    const res = await fetch(`/api/photos/?${params.toString()}`, { 
        cache: 'no-store',
        headers: {
            'Authorization': `Bearer ${token}`,
            'Content-Type': 'application/json'
        }
    })
    
    if (!res.ok) throw new Error('Failed to fetch')
    const data = await res.json()
    return data;
  }, [token])
  
  const handleToggleFavorite = async (photoId: string) => {
    setPhotos(prev => prev.map(p => 
        p.id === photoId ? { ...p, is_favorite: !p.is_favorite } : p
    ));

    try {
        await fetch(`http://localhost:8000/photos/${photoId}/favorite`, {
            method: 'POST',
             headers: { 'Authorization': `Bearer ${token}` }
        });
    } catch (e) {
        console.error(e);
    }
}

  const loadMorePhotos = useCallback(async () => {
    if (isLoading || !hasMore) return

    setIsLoading(true)
    try {
      const currentSkip = skipRef.current
      const newPhotosRaw = await fetchPhotos(currentSkip, activeSearch, currentSortOption)
      
      const safeNewPhotos = newPhotosRaw.map((p: any) => ({
        ...p,
        tags: p.tags || [],
        uploadedAt: p.uploadedAt || new Date().toISOString(),
        taken_at: p.taken_at || p.uploadedAt 
      }))

      if (safeNewPhotos.length < LIMIT) {
        setHasMore(false) 
      }

      if (safeNewPhotos.length > 0) {
        setPhotos((prev) => {
            const existingIds = new Set(prev.map(p => p.id));
            const uniqueNew = safeNewPhotos.filter((p: Photo) => !existingIds.has(p.id));
            return [...prev, ...uniqueNew];
        })
        skipRef.current += LIMIT 
      }

    } catch (error) {
      console.error("Error loading more photos:", error)
    } finally {
      setIsLoading(false)
    }
  }, [isLoading, hasMore, activeSearch, currentSortOption, fetchPhotos])

  const refreshGallery = useCallback(async (overrideSearch?: string) => {
      setIsLoading(true)
      skipRef.current = 0
      
      const queryToUse = overrideSearch !== undefined ? overrideSearch : activeSearch

      try {
          const data = await fetchPhotos(0, queryToUse, currentSortOption)
          const safeData = data.map((p: any) => ({
              ...p, 
              tags: p.tags || [], 
              taken_at: p.taken_at || p.uploadedAt
          }))
          
          setPhotos(safeData) 
          setHasMore(safeData.length >= LIMIT)
          skipRef.current = safeData.length
          
      } catch (error) {
          console.error(error)
      } finally {
          setIsLoading(false)
      }
  }, [activeSearch, currentSortOption, fetchPhotos])

  // --- EFFECTS ---

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && hasMore && !isLoading) {
          loadMorePhotos()
        }
      },
      { threshold: 0.1 } 
    )

    if (observerTarget.current) {
      observer.observe(observerTarget.current)
    }

    return () => observer.disconnect()
  }, [hasMore, isLoading, loadMorePhotos])

  useEffect(() => {
      if (isFirstRender.current) {
          isFirstRender.current = false
          return
      }
      refreshGallery()
  }, [currentSortOption, refreshGallery]) 

  const handleSearchSubmit = () => {
    if (searchQuery === activeSearch && photos.length > 0) return;
    setActiveSearch(searchQuery)
    refreshGallery(searchQuery) 
  }

  const clearAllFilters = () => {
      setSearchQuery("")
      setActiveSearch("")
      refreshGallery("") 
  }

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") {
        handleSearchSubmit()
    }
  }

  const handleDeletePhoto = async (photoId: string) => {
    setPhotos((prev) => prev.filter((p) => p.id !== photoId))
    if (selectedPhotoIndex !== null && photos[selectedPhotoIndex]?.id === photoId) {
        setSelectedPhotoIndex(null)
    }
    await fetch(`/api/photos/${photoId}`, { 
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
    }).catch(console.error)
  }

  const handleUpdateTags = (photoId: string, newTags: string[]) => {
    setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, tags: newTags } : p)))
  }

  const handleMoveToCollection = (photoId: string, collection: string) => {
    setPhotos((prev) => prev.map((p) => (p.id === photoId ? { ...p, tags: [...new Set([...p.tags, collection])] } : p)))
  }
  
  const handleAutoCleanup = async () => {
        setIsCleaning(true);
        try {
            const res = await fetch('http://localhost:8000/photos/duplicates', { 
                method: 'DELETE',
                headers: { 'Authorization': `Bearer ${token}` }
            });
            if (res.ok) {
                const data = await res.json();
                alert(data.message); 
                await refreshGallery();
            } else {
                alert("Something went wrong.");
            }
        } catch (error) {
            console.error(error);
            alert("Error connecting to server.");
        } finally {
            setIsCleaning(false);
        }
    };

  const isFiltered = activeSearch !== "";

  return (
    <div className="h-full flex flex-col bg-background">
      {/* HEADER */}
      <div className="border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-4 flex-shrink-0 sticky top-0 z-10">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center justify-between">
             <div>
                <h1 className="text-2xl font-bold text-foreground">Gallery</h1>
                <p className="text-sm text-muted-foreground mt-1">
                {photos.length} photos {isFiltered && `found`}
                </p>
             </div>
          </div>
          <div className="flex gap-2">
            {photos.length > 0 && (
                <Button 
                    variant="outline" 
                    onClick={handleAutoCleanup}
                    disabled={isCleaning}
                    className="gap-2"
                >
                    {isCleaning ? "Cleaning..." : "Remove duplicates"}
                </Button>
            )}
          </div>
          <div className="flex flex-col xl:flex-row gap-3 w-full md:w-auto items-end xl:items-center">            
            <div className="flex flex-col sm:flex-row gap-2 w-full sm:w-auto">
                <div className="relative w-full sm:w-48"> 
                    <ArrowUpDown className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground pointer-events-none" />
                    <select 
                        className="h-10 w-full appearance-none rounded-md border border-border bg-muted/50 pl-9 pr-8 text-sm focus:bg-background focus:outline-none focus:ring-1 focus:ring-ring transition-colors cursor-pointer"
                        value={currentSortOption}
                        onChange={(e) => setCurrentSortOption(e.target.value as SortOption)}
                    >
                        <option value="newest_uploaded">Recently Added</option>
                        <option value="oldest_uploaded">Oldest Added</option>
                        <option value="newest_taken">Date Taken (Newest)</option>
                        <option value="oldest_taken">Date Taken (Oldest)</option>
                    </select>
                </div>
            </div>
            <div className="relative w-full sm:w-64 lg:w-80">
                <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
                <Input
                    placeholder="Search photos..."
                    className="pl-9 pr-8 bg-muted/50 border-border focus:bg-background transition-colors"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onKeyDown={handleKeyDown}
                />
                {(searchQuery || isFiltered) && (
                    <button 
                        onClick={clearAllFilters}
                        className="absolute right-2 top-2.5 text-muted-foreground hover:text-foreground"
                        title="Clear all filters"
                    >
                        <X className="h-4 w-4" />
                    </button>
                )}
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto">
                <Button variant="outline" size="icon" onClick={() => refreshGallery()} title="Refresh">
                    <RefreshCw className={`h-4 w-4 ${isLoading && photos.length === 0 ? 'animate-spin' : ''}`} />
                </Button>
                <div className="w-px h-6 bg-border mx-1 hidden sm:block" />
                <div className="flex bg-muted/50 p-1 rounded-lg border border-border">
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        className={`h-8 w-8 p-0 rounded-md ${viewMode === "grid" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                        onClick={() => setViewMode("grid")}
                    >
                        <LayoutGrid className="h-4 w-4" />
                    </Button>
                    <Button 
                        variant="ghost" 
                        size="sm" 
                        className={`h-8 w-8 p-0 rounded-md ${viewMode === "list" ? "bg-background shadow-sm text-foreground" : "text-muted-foreground hover:text-foreground"}`}
                        onClick={() => setViewMode("list")}
                    >
                        <List className="h-4 w-4" />
                    </Button>
                </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8">
        {photos.length === 0 && !isLoading ? (
             <div className="flex flex-col items-center justify-center h-64 text-center">
                 <h3 className="text-xl font-semibold">No photos found</h3>
             </div>
        ) : (
          <div className={viewMode === "grid" ? "grid gap-4 sm:gap-6 grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5" : "space-y-4 max-w-3xl mx-auto"}>
            {photos.map((photo, index) => (
              <PhotoCard
                key={photo.id}
                photo={photo}
                token={token}
                viewMode={viewMode}
                onClick={() => setSelectedPhotoIndex(index)}
                priority={index < 6} 
                onToggleFavorite={(id) => handleToggleFavorite(id)}
                onDelete={handleDeletePhoto}
                onUpdateTags={handleUpdateTags}
                onMoveToCollection={handleMoveToCollection}
              />
            ))}
          </div>
        )}

        <div ref={observerTarget} className="h-20 py-6 flex justify-center w-full">
            {isLoading && <Loader2 className="h-8 w-8 animate-spin text-primary" />}
            {!hasMore && photos.length > 0 && (
                <p className="text-muted-foreground text-sm">No more photos</p>
            )}
        </div>
      </div>

      {selectedPhotoIndex !== null && photos[selectedPhotoIndex] && (
        <PhotoPreviewModal
          isOpen={selectedPhotoIndex !== null}
          onClose={() => setSelectedPhotoIndex(null)}
          photo={{
            ...photos[selectedPhotoIndex],
            url: `${photos[selectedPhotoIndex].url}?token=${token}`
          }}
          allPhotos={photos}
          currentIndex={selectedPhotoIndex}
          onPhotoChange={(p) => {
             const idx = photos.findIndex(x => x.id === p.id)
             if(idx !== -1) setSelectedPhotoIndex(idx)
          }}
          onDelete={() => handleDeletePhoto(photos[selectedPhotoIndex].id)}
          onUpdateTags={(tags) => handleUpdateTags(photos[selectedPhotoIndex].id, tags)}
          onMoveToCollection={(col) => handleMoveToCollection(photos[selectedPhotoIndex].id, col)}
          isFavorite={false} 
          onToggleFavorite={() => {}}
          token={token}
        />
      )}
    </div>
  )
}