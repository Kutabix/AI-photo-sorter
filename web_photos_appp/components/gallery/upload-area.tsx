"use client"

import { UploadIcon, X, Check, AlertCircle, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { useState, useRef, useEffect } from "react"
import { Card } from "@/components/ui/card"

interface UploadedFile {
  id: string
  file: File
  preview: string
  status: "pending" | "uploading" | "complete" | "error"
}

interface UploadAreaProps {
  onUpload?: (files: File[]) => void
}

export function UploadArea({ onUpload }: UploadAreaProps) {
  const [files, setFiles] = useState<UploadedFile[]>([])
  const [isDragActive, setIsDragActive] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const uploadBatch = async (filesBatch: UploadedFile[]) => {
    setFiles(prev => prev.map(f => 
      filesBatch.find(batchFile => batchFile.id === f.id) 
        ? { ...f, status: "uploading" } 
        : f
    ));

    const formData = new FormData()
    filesBatch.forEach(fileObj => {
        formData.append('files', fileObj.file)
    })

    try {
        const res = await fetch('/api/photos/upload', {
            method: 'POST',
            body: formData,
        })

        if (!res.ok) {
            throw new Error('Upload failed')
        }

        setFiles(prev => prev.map(f => 
             filesBatch.find(batchFile => batchFile.id === f.id) 
             ? { ...f, status: "complete" } 
             : f
        ))
        
        onUpload?.(filesBatch.map(f => f.file))

    } catch (error) {
        setFiles(prev => prev.map(f => 
             filesBatch.find(batchFile => batchFile.id === f.id) 
             ? { ...f, status: "error" } 
             : f
        ))
    }
  }

  const handleFiles = (newFiles: FileList) => {
    const fileArray = Array.from(newFiles).filter(file => file.type.startsWith("image/"))
    if (fileArray.length === 0) return

    const newUploadFiles: UploadedFile[] = fileArray.map(file => ({
      id: `${Date.now()}-${Math.random()}`,
      file,
      preview: URL.createObjectURL(file),
      status: "pending",
    }))

    // Dodajemy do widoku
    setFiles(prev => [...prev, ...newUploadFiles])
    
    uploadBatch(newUploadFiles)
  }

  const removeFile = (fileId: string) => {
    setFiles(prev => {
      const file = prev.find(f => f.id === fileId)
      if (file) URL.revokeObjectURL(file.preview)
      return prev.filter(f => f.id !== fileId)
    })
  }

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    if (e.type === "dragenter" || e.type === "dragover") setIsDragActive(true)
    else if (e.type === "dragleave") setIsDragActive(false)
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault(); e.stopPropagation()
    setIsDragActive(false)
    if (e.dataTransfer.files) handleFiles(e.dataTransfer.files)
  }

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files) handleFiles(e.target.files)
  }

  useEffect(() => {
    return () => files.forEach(f => URL.revokeObjectURL(f.preview))
  }, [])

  return (
    <div className="space-y-6">
      <div
        onDragEnter={handleDrag} onDragLeave={handleDrag} onDragOver={handleDrag} onDrop={handleDrop}
        className={`rounded-lg border-2 border-dashed p-8 text-center transition-colors ${
          isDragActive ? "border-primary bg-primary/5" : "border-border bg-muted/50 hover:border-primary/50"
        }`}
      >
        <div className="flex flex-col items-center gap-3">
          <div className="rounded-full bg-primary/10 p-3">
            <UploadIcon className="h-6 w-6 text-primary" />
          </div>
          <p className="font-medium text-foreground">Drag and drop photos here</p>
          <p className="text-xs text-muted-foreground">Multiple files upload supported</p>
          <Button variant="outline" onClick={() => inputRef.current?.click()}>Select Photos</Button>
          <input ref={inputRef} type="file" multiple accept="image/*" onChange={handleChange} className="hidden" />
        </div>
      </div>

      {files.length > 0 && (
        <div className="grid gap-3 grid-cols-2 sm:grid-cols-3 md:grid-cols-4 max-h-[500px] overflow-y-auto pr-2">
            {files.map(file => (
              <Card key={file.id} className="overflow-hidden relative aspect-square group">
                <img src={file.preview} className="h-full w-full object-cover transition-opacity group-hover:opacity-75" />
                
                <div className="absolute inset-0 flex items-center justify-center bg-black/20 pointer-events-none">
                    {file.status === 'uploading' && <Loader2 className="w-8 h-8 text-white animate-spin drop-shadow-md" />}
                    {file.status === 'complete' && <Check className="w-8 h-8 text-green-400 drop-shadow-md" />}
                    {file.status === 'error' && <AlertCircle className="w-8 h-8 text-red-500 drop-shadow-md" />}
                </div>

                <button 
                    onClick={() => removeFile(file.id)} 
                    className="absolute right-1 top-1 bg-black/50 hover:bg-red-500 text-white rounded-full p-1 transition-colors"
                >
                    <X className="w-4 h-4" />
                </button>
              </Card>
            ))}
        </div>
      )}
    </div>
  )
}