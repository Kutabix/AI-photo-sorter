import { cookies } from "next/headers";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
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

interface PersonData {
  photos: PhotoItem[];
  token: string;
}

async function getPersonPhotos(id: string): Promise<PersonData> {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  if (!token) return { photos: [], token: "" };

  try {
    const res = await fetch(`http://localhost:8000/people/${id}/photos`, {
      headers: { Authorization: `Bearer ${token}` },
      cache: "no-store",
    });

    if (!res.ok) {
      console.error("Failed to fetch person photos", res.status);
      return { photos: [], token };
    }

    const photos = (await res.json()) as PhotoItem[];
    return { photos, token };
  } catch (error) {
    console.error("Error fetching person photos:", error);
    return { photos: [], token };
  }
}

type Props = {
  params: Promise<{ id: string }>;
};

export default async function PersonDetailPage(props: Props) {
  const params = await props.params;
  const personId = params.id;
  const { photos, token } = await getPersonPhotos(personId);

  return (
    <Layout>
      <div className="h-full flex flex-col">
        {/* NAGŁÓWEK (Sticky) */}
        <div className="sticky top-0 z-10 border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Link href="/faces">
                <Button variant="ghost" size="icon">
                  <ArrowLeft className="h-4 w-4" />
                </Button>
              </Link>
              <div>
                <h1 className="text-lg sm:text-xl font-bold">Person Details</h1>
                <p className="text-xs text-muted-foreground">{photos.length} photos</p>
              </div>
            </div>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto p-6 sm:p-8">
          {photos.length === 0 ? (
            <div className="text-center py-20 text-muted-foreground">
              Brak zdjęć przypisanych do tej osoby.
            </div>
          ) : (
            <GroupedPhotoGrid photos={photos} token={token} />
          )}
        </div>
      </div>
    </Layout>
  );
}