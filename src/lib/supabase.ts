import { createClient } from '@supabase/supabase-js';

export interface Category {
  id: string;
  name: string;
  slug: string;
  display_order: number;
}

export interface Nominee {
  id: string;
  code: string;
  full_name: string;
  category_id: string;
  bio: string | null;
  photo_url: string | null;
  votes_count: number;
  is_active: boolean;
  categories?: { name: string };
}

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY
);

/** Appelle une Edge Function et renvoie un message d'erreur lisible en français. */
export async function invokeFn<T = any>(name: string, body: object): Promise<T> {
  const { data, error } = await supabase.functions.invoke(name, { body });
  if (error) {
    let msg = 'Service indisponible, veuillez réessayer.';
    try {
      const b = await (error as any).context.json();
      if (b?.error) msg = b.error;
    } catch {
      /* ignore */
    }
    throw new Error(msg);
  }
  if (!data?.success) throw new Error(data?.error || 'Opération refusée.');
  return data as T;
}
