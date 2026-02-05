import { cookies } from "next/headers";
import LocationsClient from "./locations-view"; 
import { Layout } from '@/components/layout'; 

export default async function LocationsPage() {
  const cookieStore = await cookies();
  const token = cookieStore.get("access_token")?.value;

  return (
    <Layout>
      <LocationsClient token={token} />
    </Layout>
  );
}