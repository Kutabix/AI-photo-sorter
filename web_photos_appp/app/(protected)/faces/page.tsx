import { cookies } from "next/headers"; 
import Link from "next/link";
import { User, ScanFace } from "lucide-react";
import { Layout } from '@/components/layout'

interface Person {
  id: number;
  name: string;
  count: number;
  thumbnail_url: string;
}

async function getFaces(token: string | undefined) {

  if (!token) return [];

  try {
    const res = await fetch("http://localhost:8000/people", {
      method: "GET",
      headers: {
        "Authorization": `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      cache: "no-store", 
    });

    if (!res.ok) {
      console.error("Backend error:", res.status, await res.text());
      return [];
    }

    return (await res.json()) as Person[];
  } catch (error) {
    console.error("Fetch error:", error);
    return [];
  }
}

export default async function FacesPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  const people = await getFaces(token);

  return (
    <Layout>

        <div className="h-full flex flex-col">
        <div className="border-b border-border bg-card px-4 sm:px-6 lg:px-8 py-3 sm:py-4">
            <div className="flex items-center gap-2">
            <div>
                <h1 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
                Faces
                </h1>
                <p className="text-xs sm:text-sm text-muted-foreground">
                {people.length} people found in your photos
                </p>
            </div>
            </div>
        </div>

        <div className="flex-1 overflow-auto px-4 sm:px-6 lg:px-8 py-6 bg-background/50">
            {people.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center text-center opacity-80">
                <div className="mx-auto flex size-20 items-center justify-center rounded-full bg-muted mb-4">
                <ScanFace className="size-10 text-muted-foreground" />
                </div>
                <h3 className="text-lg font-semibold">No faces found yet</h3>
                <p className="text-sm text-muted-foreground max-w-sm mt-2">
                Upload photos with people.
                </p>
            </div>
            ) : (
                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-6">
                {people.map((person) => (
                    <Link
                    key={person.id}
                    href={`/faces/${person.id}`}
                    className="group flex flex-col items-center gap-3 cursor-pointer"
                    >
                    <div className="relative aspect-square w-full max-w-[160px] overflow-hidden rounded-full border-2 border-border shadow-sm transition-all duration-300 group-hover:border-primary group-hover:shadow-md group-hover:scale-105">
                    {/* Używamy zwykłego img, bo Next Image wymaga konfiguracji domen */}
                    <img
                        src={`${person.thumbnail_url}?token=${token}`}
                        alt={person.name}
                        className="h-full w-full object-cover"
                        />
                    </div>

                </Link>
                ))}
            </div>
            )}
        </div>
        </div>
    </Layout>
  );
}