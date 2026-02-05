"use client"

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { MapPin, Map, Loader2, AlertCircle } from 'lucide-react'
import { Card, CardContent } from "@/components/ui/card"

type LocationGroup = {
  city: string
  country?: string | null
  count: number
  cover_photo_id: string 
}

interface LocationsClientProps {
  token: string | undefined;
}

export default function LocationsClient({ token }: LocationsClientProps) {
  const router = useRouter()
  const [locations, setLocations] = useState<LocationGroup[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchLocations = async () => {
      if (!token) {
        setError('Brak autoryzacji. Zaloguj się ponownie.')
        setIsLoading(false)
        return
      }

      try {
        const response = await fetch("http://127.0.0.1:8000/locations/", {
          headers: {
            "Authorization": `Bearer ${token}`,
            "Content-Type": "application/json"
          }
        })
        
        if (response.status === 401) {
             throw new Error("Sesja wygasła")
        }

        if (!response.ok) {
          throw new Error('Failed to fetch locations')
        }

        const data = await response.json()
        setLocations(data.items)
      } catch (err) {
        console.error("Error fetching locations:", err)
        setError(err instanceof Error ? err.message : 'Could not load locations.')
      } finally {
        setIsLoading(false)
      }
    }

    fetchLocations()
  }, [token]) 

  const getThumbnailUrl = (photoId: string) => {
    if (!token) return "";
    return `http://127.0.0.1:8000/locations/photo/${photoId}/view?token=${token}`
  }

  const handleLocationClick = (cityName: string) => {
    router.push(`/locations/${encodeURIComponent(cityName)}`)
  }

  
  if (isLoading) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 text-muted-foreground py-20">
            <Loader2 className="size-10 animate-spin" />
            <p>Fetching locations...</p>
        </div>
      )
  }

  if (error) {
      return (
        <div className="flex h-full flex-col items-center justify-center gap-4 text-destructive py-20">
            <AlertCircle className="size-10" />
            <p>{error}</p>
        </div>
      )
  }

  if (!isLoading && locations.length === 0) {
      return (
        <div className="flex h-full items-center justify-center py-20">
            <div className="text-center">
            <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-muted">
                <Map className="size-10 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-lg font-semibold text-foreground">
                No locations found
            </h3>
            <p className="mt-2 text-sm text-muted-foreground">
                Upload photos with GPS data to populate this list.
            </p>
            </div>
        </div>
      )
  }

  return (
    <div className="h-full flex flex-col">
        {/* --- HEADER --- */}
        <div className="border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-3 sm:py-4 mb-6">
          <div className="flex items-center gap-2">
            <div>
              <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
                Locations
              </h1>
              <p className="text-xs sm:text-sm text-muted-foreground">
                 {locations.length} location{locations.length !== 1 ? 's' : ''} found
              </p>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-auto px-3 sm:px-6 lg:px-8 py-4">
            
            <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {locations.map((location) => (
                <Card
                    key={location.city}
                    className="group cursor-pointer overflow-hidden transition-all hover:shadow-lg hover:ring-2 hover:ring-primary/20"
                    onClick={() => handleLocationClick(location.city)}
                >
                    <CardContent className="p-0">
                    <div className="relative aspect-[4/3] overflow-hidden bg-muted">
                        <img
                        src={getThumbnailUrl(location.cover_photo_id)}
                        alt={`Photos from ${location.city}`}
                        loading="lazy"
                        className="size-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        
                        <div className="absolute bottom-2 left-2 max-w-[90%] rounded-md bg-black/60 px-2 py-1 backdrop-blur-sm transition-opacity group-hover:bg-black/70">
                        <div className="flex items-center gap-1.5 overflow-hidden">
                            <MapPin className="size-3 shrink-0 text-white" />
                            <span className="truncate text-xs font-medium text-white">
                            {location.city}
                            </span>
                        </div>
                        </div>
                    </div>

                    <div className="p-4">
                        <div className="flex items-start justify-between gap-2">
                        <div>
                            <h3 className="truncate font-semibold text-foreground" title={location.city}>
                            {location.city}
                            </h3>
                            {location.country && (
                            <p className="mt-1 truncate text-sm text-muted-foreground">
                                {location.country}
                            </p>
                            )}
                        </div>
                        <div className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-xs font-medium text-secondary-foreground">
                            {location.count}
                        </div>
                        </div>
                    </div>
                    </CardContent>
                </Card>
                ))}
            </div>
        </div>
    </div>
  )
}