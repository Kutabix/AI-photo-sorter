import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft, MapPin } from "lucide-react";
import { GroupedPhotoGrid } from "@/components/gallery/grouped-photo-grid";
import { Layout } from "@/components/layout";
import { Button } from "@/components/ui/button";

interface PhotoItem {
  id: string;
  url: string;
  uploaded_at: string;
  taken_at?: string | null;
  city: string | null;
  
  country: string | null;
  ai_tags?: string[];
}

interface LocationData {
  photos: PhotoItem[];
  token: string;
}

async function getLocationPhotos(city: string): Promise<LocationData> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  if (!token) return { photos: [], token: "" };

  const decodedCity = decodeURIComponent(city); 

  try {
    const res = await fetch(`http://localhost:8000/locations/${decodedCity}/photos`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error(`Failed to fetch photos for ${decodedCity}`, res.status);
      return { photos: [], token };
    }

    const photos = (await res.json()) as PhotoItem[];
    return { photos, token };
  } catch (error) {
    console.error("Error fetching location photos:", error);
    return { photos: [], token };
  }
}

type Props = {
  params: Promise<{ city: string }>;
};

export default async function CityPage(props: Props) {
  const params = await props.params;
  const cityName = decodeURIComponent(params.city);
  
  const { photos, token } = await getLocationPhotos(params.city);
  console.log("kutas", photos)
  return (
    <Layout>
      <div className="h-full flex flex-col">
        {/* NAGŁÓWEK (Sticky) */}
        <div className="sticky top-0 z-10 border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link href="/locations">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <h1 className="text-lg sm:text-xl font-bold flex items-center gap-2 capitalize">
                   <MapPin className="w-5 h-5 text-primary" />
                   {cityName}
                </h1>
                <p className="text-xs text-muted-foreground">
                    {photos.length} {photos.length === 1 ? 'photo' : 'photos'}
                </p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          {photos.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              Brak zdjęć w lokalizacji: {cityName}.
            </div>
          ) : (
            <GroupedPhotoGrid photos={photos} token={token} />
          )}
        </div>
      </div>
    </Layout>
  );
}