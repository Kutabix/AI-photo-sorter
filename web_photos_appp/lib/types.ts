export interface User {
  id: string;
  username: string;
  email: string;
}

export interface Photo {
  id: string;
  url: string;
  title: string; 
  width?: number;
  height?: number;
  tags: string[];
  uploadedAt: string;        
  taken_at?: string | null;  
  file_size_bytes: number;
  is_favorite: boolean;
  city?: string | null;
  country?: string | null;
  processing_status: "PENDING" | "COMPLETED" | "FAILED";
}

export interface Album {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  created_at: string;
  photo_count: number;       
  cover_photo_id: string | null; 
}