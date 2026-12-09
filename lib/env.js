export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "";
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "";

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

// Keep these IDs aligned with the private buckets configured in the live
// Supabase project. Product media and downloadable files remain private;
// access is issued through short-lived signed URLs after RLS checks.
export const PRODUCT_FILES_BUCKET = "kaisalvora-products";
export const PRODUCT_MEDIA_BUCKET = "kaisalvora-media";
