"use client"

import { X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, KeyboardEvent } from "react"

interface CreateAlbumModalProps {
  isOpen: boolean
  onClose: () => void
  onCreate: (title: string, description: string) => void 
}

export function CreateAlbumModal({ isOpen, onClose, onCreate }: CreateAlbumModalProps) {
  const [title, setTitle] = useState("") // Zmieniono name na title
  const [description, setDescription] = useState("")

  if (!isOpen) return null

  const handleCreate = () => {
    if (title.trim()) {
      onCreate(title.trim(), description.trim())
      setTitle("")
      setDescription("")
    }
  }

  // Obsługa klawisza Enter
  const handleKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && title.trim()) {
      handleCreate()
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-lg" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Create New Album</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-foreground">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Form */}
        <div className="mb-6 space-y-4">
          <div>
            <label htmlFor="album-title" className="block text-xs font-semibold uppercase text-muted-foreground mb-2">
              Album Title
            </label>
            <input
              id="album-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="e.g., Summer Vacation 2024"
              autoFocus // Automatycznie ustawia kursor w polu
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary"
            />
          </div>

          <div>
            <label
              htmlFor="album-description"
              className="block text-xs font-semibold uppercase text-muted-foreground mb-2"
            >
              Description (Optional)
            </label>
            <textarea
              id="album-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Describe your album..."
              rows={3}
              className="w-full px-3 py-2 rounded-lg border border-border bg-background text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary resize-none"
            />
          </div>
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancel
          </Button>
          <Button onClick={handleCreate} disabled={!title.trim()} className="flex-1">
            Create Album
          </Button>
        </div>
      </div>
    </div>
  )
}