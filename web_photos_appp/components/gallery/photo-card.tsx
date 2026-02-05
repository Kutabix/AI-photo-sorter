"use client"

import { Card } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Heart, Eye, Download } from "lucide-react"
import Image from "next/image"
import { Photo } from "@/lib/types"

interface PhotoCardProps {
  photo: Photo
  viewMode: "grid" | "list"
  onClick: () => void
  priority?: boolean 
  token: string
  
  onDelete?: (photoId: string) => void
  onUpdateTags?: (photoId: string, tags: string[]) => void
  onMoveToCollection?: (photoId: string, collection: string) => void
  onToggleFavorite?: (photoId: string) => void
}

export function PhotoCard({
  photo,
  viewMode,
  onClick,
  priority = false,
  onDelete,
  token,
  onUpdateTags,
  onMoveToCollection,
  onToggleFavorite, 
}: PhotoCardProps) {
  
  const isFavorite = photo.is_favorite;

  const formattedDate = new Date(photo.taken_at || photo.uploadedAt).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
  })

  const handleHeartClick = (e: React.MouseEvent) => {
      e.stopPropagation();
      onToggleFavorite?.(photo.id);
  };

  if (viewMode === "list") {
    return (
      <Card
        className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 hover:bg-muted transition-colors cursor-pointer border border-border shadow-sm rounded-lg"
        onClick={onClick} 
      >
        <div className="relative h-32 w-32 sm:h-20 sm:w-20 rounded-lg overflow-hidden flex-shrink-0 bg-muted">
          <Image
            src={`http://localhost:8000/photos/${photo.id}/thumbnail?token=${token}` || "/placeholder.svg"}
            alt={photo.title || "img"}
            fill
            priority={priority}
            unoptimized
            className="object-cover"
            sizes="128px"
          />
        </div>
        
        <div className="flex-1 min-w-0">
          <h3 className="font-semibold text-foreground text-sm sm:text-base truncate">{photo.title}</h3>
          <p className="text-xs text-muted-foreground mt-1">{formattedDate}</p>
          <div className="mt-3 sm:mt-2 flex gap-2 flex-wrap">
            {photo.tags.slice(0, 5).map((tag) => (
              <Badge key={tag} variant="secondary" className="text-xs font-medium">
                {tag}
              </Badge>
            ))}
          </div>
        </div>
        
        <div className="flex gap-2 flex-shrink-0">
          <button
            onClick={handleHeartClick}
            className="p-2 rounded-lg hover:bg-muted transition-colors"
            aria-label={isFavorite ? "Remove from favorites" : "Add to favorites"}
          >
            <Heart className={`h-5 w-5 ${isFavorite ? "fill-red-500 text-red-500" : "text-muted-foreground"}`} />
          </button>
          <button className="p-2 rounded-lg hover:bg-muted transition-colors hidden sm:block">
            <Download className="h-5 w-5 text-muted-foreground" />
          </button>
        </div>
      </Card>
    )
  }

  return (
    <Card
      className="overflow-hidden group cursor-pointer hover:shadow-lg transition-all duration-300 h-full flex flex-col border border-border rounded-lg bg-card"
      onClick={onClick} 
    >
      <div className="relative aspect-square overflow-hidden bg-muted">
        <Image
          src={`http://localhost:8000/photos/${photo.id}/thumbnail?token=${token}` || "/placeholder.svg"}
          alt={photo.title || "img"}
          fill
          unoptimized
          priority={priority} 
          className="object-cover transition-transform duration-500 group-hover:scale-110"
          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
        />
        
        <div className="absolute inset-0 flex items-end justify-between bg-gradient-to-t from-black/80 via-black/20 to-transparent p-4 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
          <div className="min-w-0 flex-1 mr-2">
            <p className="text-white text-sm font-semibold truncate">{photo.title}</p>
            <p className="text-white/70 text-xs mt-1">{formattedDate}</p>
          </div>
          
          <button
            onClick={(e) => {
              e.stopPropagation()
              onClick() 
            }}
            className="rounded-full bg-white/20 backdrop-blur-sm p-2 transition-all hover:bg-white/40 hidden sm:flex"
            aria-label="Preview photo"
          >
            <Eye className="h-5 w-5 text-white" />
          </button>
        </div>

        <button
          onClick={handleHeartClick}
          className={`absolute right-3 top-3 rounded-full p-2 transition-all hover:scale-110 ${
             isFavorite ? "opacity-100 bg-white" : "opacity-0 group-hover:opacity-100 bg-black/40 hover:bg-white"
          }`}
        >
          <Heart className={`h-5 w-5 ${isFavorite ? "fill-red-500 text-red-500" : "text-white group-hover:text-red-500"}`} />
        </button>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h3 className="font-semibold text-foreground text-sm line-clamp-1" title={photo.title}>
            {photo.title}
        </h3>
        
        <div className="mt-3 flex gap-1.5 flex-wrap">
          {photo.tags.map((tag) => (
            <Badge key={tag} variant="secondary" className="text-[10px] px-1.5 h-5 font-medium">
              {tag}
            </Badge>
          ))}
        </div>
      </div>
      
    </Card>
  )
}