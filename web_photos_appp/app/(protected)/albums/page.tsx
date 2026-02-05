import { cookies } from "next/headers";
import AlbumsView from "./albums-view";

export default async function AlbumsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  return <AlbumsView initialToken={token} />;
}