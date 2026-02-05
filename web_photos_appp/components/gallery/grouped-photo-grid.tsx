"use client";

import { useState, useMemo } from "react";
import { ImageIcon } from "lucide-react";
import { PhotoPreviewModal } from "./photo-preview-modal";
import type { Photo } from "@/lib/types"; 

interface PhotoItemInput {
  id: string;
  url: string;
  taken_at?: string | null;
  uploaded_at: string;
  ai_tags?: string[];
  albums?: { id: string; title: string }[]; 
  city: string | null;
  country: string | null;
}

interface GroupedPhotoGridProps {
  photos: PhotoItemInput[];
  token: string;
  onDelete?: (id: string) => void;
}

const getDateLabel = (dateString: string) => {
  const date = new Date(dateString);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  const isSameDay = (d1: Date, d2: Date) => 
    d1.getFullYear() === d2.getFullYear() &&
    d1.getMonth() === d2.getMonth() &&
    d1.getDate() === d2.getDate();

  if (isSameDay(date, now)) return "Dzisiaj";
  if (isSameDay(date, yesterday)) return "Wczoraj";

  return new Intl.DateTimeFormat("pl-PL", {
    day: "numeric",
    month: "long",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  }).format(date);
};

export function GroupedPhotoGrid({ photos, token, onDelete }: GroupedPhotoGridProps) {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);

const processedPhotos = useMemo(() => {
    const mapped = photos.map((p) => {
      
      let rawDate = p.taken_at || p.uploaded_at;

      if (!rawDate || isNaN(new Date(rawDate).getTime())) {
          rawDate = new Date().toISOString(); 
      }

      return {
        ...p, 
        
        id: p.id.toString(),
        url: `${p.url}?token=${token}`,
        title: `Zdjęcie ${p.id}`,
        
        tags: p.ai_tags || [], 
        ai_tags: p.ai_tags || [],

        albums: p.albums || [],
        
        uploadedAt: p.uploaded_at || rawDate, 
        taken_at: rawDate,      
        
        _sortDate: rawDate,
        processing_status: "COMPLETED" as const,
        city: p.city,
        country: p.country,
      };
    });

    return mapped.sort((a, b) => {
      return new Date(b._sortDate).getTime() - new Date(a._sortDate).getTime();
    });
  }, [photos, token]);

  const groupedPhotos = useMemo(() => {
    const groups: Record<string, any[]> = {};

    processedPhotos.forEach((photo) => {
      const dateStr = photo._sortDate; 
      const dateKey = new Date(dateStr).toISOString().split("T")[0];

      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(photo);
    });

    return groups;
  }, [processedPhotos]);

  // --- HANDLERS ---
  const handlePhotoClick = (photoId: string) => {
    const index = processedPhotos.findIndex((p) => p.id === photoId);
    if (index !== -1) {
      setCurrentIndex(index);
      setIsModalOpen(true);
    }
  };

  const handlePhotoChange = (photo: Photo) => {
    const newIndex = processedPhotos.findIndex((p) => p.id === photo.id);
    if (newIndex !== -1) {
      setCurrentIndex(newIndex);
    }
  };

  if (photos.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-muted-foreground space-y-4">
        <ImageIcon className="h-12 w-12 opacity-20" />
        <p>Brak zdjęć.</p>
      </div>
    );
  }

  const sortedGroupKeys = Object.keys(groupedPhotos).sort((a, b) => {
    return new Date(b).getTime() - new Date(a).getTime();
  });

  return (
    <>
      <div className="space-y-8 pb-10">
        {sortedGroupKeys.map((dateKey) => (
          <div key={dateKey}>
            <h3 className="mb-2 text-sm font-semibold text-muted-foreground uppercase tracking-wider px-1">
              {getDateLabel(dateKey)}
            </h3>

            <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 gap-1">
              {groupedPhotos[dateKey].map((photo) => (
                <div
                  key={photo.id}
                  onClick={() => handlePhotoClick(photo.id)}
                  className="group relative aspect-square overflow-hidden bg-muted cursor-pointer rounded-sm"
                >
                  <img
                    src={photo.url}
                    alt={photo.title}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {isModalOpen && (
        <PhotoPreviewModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          
          allPhotos={processedPhotos as unknown as Photo[]}
          currentIndex={currentIndex}
          photo={processedPhotos[currentIndex] as unknown as Photo}
          
          onPhotoChange={handlePhotoChange}
          onDelete={onDelete ? () => onDelete(processedPhotos[currentIndex].id) : undefined}
          onToggleFavorite={() => {}} 
          isFavorite={false}

          token={token}
        />
      )}
    </>
  );
}