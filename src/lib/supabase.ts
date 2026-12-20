import { createClient } from "@supabase/supabase-js";

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!supabaseUrl || !supabaseAnonKey) {
  console.error(
    "Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY in your .env file."
  );
}

export const supabase = createClient(supabaseUrl || "", supabaseAnonKey || "");

export interface Delegate {
  id: string;
  name: string;
  mobile: string;
  pass_id: string;
  sector: string;
  designation: string;
  is_checked_in: boolean;
  checked_in_at: string | null;
  created_at: string;
}