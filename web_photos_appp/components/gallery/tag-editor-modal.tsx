"use client"

import { X, Plus, Trash2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useState } from "react"

interface TagEditorModalProps {
  isOpen: boolean
  onClose: () => void
  currentTags: string[]
  onSave: (tags: string[]) => void
}

export function TagEditorModal({ isOpen, onClose, currentTags, onSave }: TagEditorModalProps) {
  const [tags, setTags] = useState<string[]>(currentTags)
  const [inputValue, setInputValue] = useState("")

  if (!isOpen) return null

  const addTag = () => {
    if (inputValue.trim() && !tags.includes(inputValue.trim())) {
      setTags([...tags, inputValue.trim()])
      setInputValue("")
    }
  }

  const removeTag = (tag: string) => {
    setTags(tags.filter((t) => t !== tag))
  }

  const handleSave = () => {
    onSave(tags)
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50" onClick={onClose}>
      <div className="w-full max-w-md rounded-lg bg-card p-6 shadow-lg" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-semibold text-foreground">Edit Tags</h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="text-foreground">
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Tag input */}
        <div className="mb-4 flex gap-2">
          <Input
            placeholder="Add new tag..."
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            onKeyPress={(e) => e.key === "Enter" && addTag()}
            className="flex-1"
          />
          <Button onClick={addTag} className="bg-primary text-primary-foreground hover:bg-primary/90" size="icon">
            <Plus className="h-4 w-4" />
          </Button>
        </div>

        {/* Current tags */}
        <div className="mb-6 space-y-2">
          <p className="text-xs font-semibold uppercase text-muted-foreground">Tags</p>
          {tags.length > 0 ? (
            <div className="flex flex-wrap gap-2">
              {tags.map((tag) => (
                <div key={tag} className="flex items-center gap-2 rounded-full bg-primary/10 px-3 py-1">
                  <span className="text-sm text-foreground">{tag}</span>
                  <button
                    onClick={() => removeTag(tag)}
                    className="text-muted-foreground hover:text-destructive transition-colors"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">No tags added yet</p>
          )}
        </div>

        {/* Actions */}
        <div className="flex gap-2">
          <Button variant="outline" onClick={onClose} className="flex-1 bg-transparent">
            Cancel
          </Button>
          <Button onClick={handleSave} className="flex-1">
            Save Tags
          </Button>
        </div>
      </div>
    </div>
  )
}
