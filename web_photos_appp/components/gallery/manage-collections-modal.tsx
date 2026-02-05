"use client"

import { X, Folder, Check, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useEffect } from "react"

export interface SimpleAlbum {
  id: string
  title: string
}

interface ManageCollectionsModalProps {
  isOpen: boolean
  onClose: () => void
  availableAlbums: SimpleAlbum[] 
  currentAlbumIds?: string[]
  onSave: (selectedAlbumIds: string[]) => void
  isLoading?: boolean
}

export function ManageCollectionsModal({ 
  isOpen, 
  onClose, 
  currentAlbumIds = [], 
  availableAlbums = [], 
  onSave,
  isLoading = false
}: ManageCollectionsModalProps) {
  
  const [selectedIds, setSelectedIds] = useState<string[]>([])

  useEffect(() => {
    if (isOpen) {
      const validIdsSet = new Set(availableAlbums.map(a => String(a.id)))
      
      const cleanSelection = currentAlbumIds
        .map(id => String(id))
        .filter(id => validIdsSet.has(id))
      
      setSelectedIds(cleanSelection)
    }
  }, [isOpen, currentAlbumIds, availableAlbums])

  if (!isOpen) return null

  const toggleAlbum = (albumId: string) => {
    setSelectedIds((prev) => {
      if (prev.includes(albumId)) {
        return prev.filter((id) => id !== albumId)
      } else {
        return [...prev, albumId]
      }
    })
  }

  const handleSave = () => {
    onSave(selectedIds)
  }

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 animate-in fade-in duration-200" 
      onClick={onClose}
    >
      <div 
        className="w-full max-w-md rounded-xl bg-card border border-border shadow-2xl overflow-hidden flex flex-col max-h-[85vh]" 
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="p-4 border-b border-border flex items-center justify-between shrink-0">
          <div>
            <h2 className="text-lg font-semibold text-foreground">Manage Collections</h2>
            <p className="text-sm text-muted-foreground">Select albums for this photo</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose} className="h-8 w-8 text-muted-foreground hover:text-foreground">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Collections list */}
        <div className="overflow-y-auto p-4 flex-1">
          {availableAlbums.length === 0 ? (
             <div className="text-center py-8 text-muted-foreground">
                No albums found. Create one first!
             </div>
          ) : (
            <div className="space-y-2">
              {availableAlbums.map((album) => {
                const isSelected = selectedIds.includes(album.id)
                
                return (
                  <div
                    key={album.id}
                    onClick={() => toggleAlbum(album.id)}
                    className={`
                      group flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-all duration-200
                      ${isSelected 
                        ? "bg-primary/5 border-primary/50 shadow-sm" 
                        : "bg-background border-transparent hover:bg-muted/50 hover:border-border"
                      }
                    `}
                  >
                    {/* Custom Checkbox UI */}
                    <div className={`
                      h-5 w-5 rounded border flex items-center justify-center transition-colors
                      ${isSelected 
                        ? "bg-primary border-primary text-primary-foreground" 
                        : "border-muted-foreground/30 bg-transparent group-hover:border-primary/50"
                      }
                    `}>
                      {isSelected && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                    </div>

                    {/* Icon & Label */}
                    <div className="flex items-center gap-3 flex-1">
                      <Folder className={`h-4 w-4 transition-colors ${isSelected ? "text-primary" : "text-muted-foreground"}`} />
                      <span className={`text-sm font-medium ${isSelected ? "text-foreground" : "text-muted-foreground group-hover:text-foreground"}`}>
                        {album.title}
                      </span>
                    </div>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-border bg-muted/20 shrink-0 flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button onClick={handleSave} disabled={isLoading} className="flex-1">
            {isLoading && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Save Changes ({selectedIds.length})
          </Button>
        </div>
      </div>
    </div>
  )
}