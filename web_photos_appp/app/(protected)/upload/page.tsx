"use client"

import { useState } from "react"
import { Layout } from "@/components/layout/layout"
import { UploadArea } from "@/components/gallery/upload-area"
import { Button } from "@/components/ui/button"
import Link from 'next/link';

export default function UploadPage() {
  const [uploadedCount, setUploadedCount] = useState(0)

  const handleUpload = (files: File[]) => {
    setUploadedCount((prev) => prev + files.length)
  }
  

  return (
    <Layout>
      <div className="flex items-center justify-center min-h-screen p-4">
        <div className="w-full max-w-2xl">
          {/* Upload Area */}
          <UploadArea onUpload={handleUpload} />

          {uploadedCount > 0 && (
            <div className="mt-8 p-4 bg-primary/10 text-primary rounded-lg">
              <p className="font-medium">Successfully uploaded {uploadedCount} photo(s)!</p>
              <Link href={"/"}>
                <Button
                  variant="outline"
                  className="mt-3 border-primary text-primary hover:bg-primary/10 bg-transparent"
                  >
                  Back to Gallery
                </Button>
              </Link>
            </div>
          )}
        </div>
      </div>
    </Layout>
  )
}
