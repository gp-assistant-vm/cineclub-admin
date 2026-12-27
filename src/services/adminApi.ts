import { createClient } from '@supabase/supabase-js';
import type { InvitedEmail, MovieEventRow, MovieSchedule, ReservationRow } from '~/types';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

const ADMIN_KEY = 'cineclub_admin_user';

export function getStoredAdmin(): string | null {
  return localStorage.getItem(ADMIN_KEY);
}

export function setStoredAdmin(email: string | null): void {
  if (email) localStorage.setItem(ADMIN_KEY, email);
  else localStorage.removeItem(ADMIN_KEY);
}

export async function sendEmailViaResend(params: {
  to: string;
  subject: string;
  html: string;
}): Promise<{ ok: boolean; id?: string; error?: string }> {
  try {
    const res = await fetch('/api/send-email', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
    });
    const data = await res.json();
    if (!res.ok) {
      return { ok: false, error: data.error || 'Email failed' };
    }
    return { ok: true, id: data.id };
  } catch (err: any) {
    return { ok: false, error: err?.message || 'Network error' };
  }
}

export async function verifyAdminEmail(emailInput: string): Promise<{ ok: boolean; error?: string }> {
  const email = emailInput.trim().toLowerCase();
  const { data, error } = await supabase
    .from('invited_emails')
    .select('email')
    .eq('email', email)
    .maybeSingle();

  if (error) return { ok: false, error: error.message };
  if (!data) return { ok: false, error: 'Email is not on the CineClub allowlist.' };
  return { ok: true };
}

export async function listInvitedEmails(): Promise<InvitedEmail[]> {
  const { data } = await supabase
    .from('invited_emails')
    .select('email, invited_by, invite_token, status, full_name, created_at')
    .order('created_at', { ascending: false });
  return (data || []) as InvitedEmail[];
}

export async function addInviteEmail(
  email: string,
  invitedBy: string,
): Promise<{ token?: string; error?: string }> {
  const clean = email.trim().toLowerCase();
  const token = Array.from(crypto.getRandomValues(new Uint8Array(12)))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');

  const { error } = await supabase.from('invited_emails').upsert(
    {
      email: clean,
      invited_by: invitedBy,
      invite_token: token,
      status: 'pending',
    },
    { onConflict: 'email' },
  );
  return { token, error: error?.message };
}

export async function removeInviteEmail(email: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('invited_emails').delete().eq('email', email);
  return { error: error?.message };
}

export async function enrichMovieMedia(
  title: string,
  existingPoster?: string,
): Promise<{ posterUrl: string; trailerUrl: string }> {
  const queries = [title.trim(), title.split(':')[0].trim()].filter(Boolean);
  for (const q of queries) {
    try {
      const res = await fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=us&limit=15`,
      );
      const data = await res.json();
      const hits = (data.results || []) as Array<{
        artworkUrl100?: string;
        previewUrl?: string;
      }>;
      const movies = hits.filter((h: any) => h.kind === 'feature-movie');
      const hit = movies.find((h) => h.previewUrl && h.artworkUrl100) || movies[0] || hits.find((h) => h.artworkUrl100);
      if (hit) {
        return {
          posterUrl:
            existingPoster ||
            (hit.artworkUrl100 ? hit.artworkUrl100.replace('100x100bb', '600x900bb') : ''),
          trailerUrl:
            hit.previewUrl ||
            `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} official trailer`)}`,
        };
      }
    } catch {
      // try next variant
    }
  }
  return {
    posterUrl: existingPoster || '',
    trailerUrl: `https://www.youtube.com/results?search_query=${encodeURIComponent(`${title} official trailer`)}`,
  };
}

export async function listMovies(): Promise<MovieEventRow[]> {
  const { data } = await supabase
    .from('movie_events')
    .select('*')
    .order('created_at', { ascending: false });
  return (data || []) as MovieEventRow[];
}

export async function updateMovie(
  id: string,
  patch: Partial<
    Pick<MovieEventRow, 'title' | 'genre' | 'description' | 'poster_url' | 'trailer_url' | 'schedules'>
  >,
): Promise<{ error?: string }> {
  const { error } = await supabase.from('movie_events').update(patch).eq('id', id);
  return { error: error?.message };
}

export async function createMovie(params: {
  title: string;
  genre: string;
  description: string;
  poster_url: string;
  trailer_url?: string;
  schedules: MovieSchedule[];
  host_email: string;
}): Promise<{ error?: string }> {
  const { error } = await supabase.from('movie_events').insert({
    ...params,
    host_name: 'CineClub Admin',
    is_community: false,
  });
  return { error: error?.message };
}

export async function deleteMovie(id: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('movie_events').delete().eq('id', id);
  return { error: error?.message };
}

export async function listReservations(): Promise<ReservationRow[]> {
  const { data } = await supabase
    .from('reservations')
    .select('*')
    .order('booked_at', { ascending: false });
  return (data || []) as ReservationRow[];
}

export async function deleteReservation(id: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('reservations').delete().eq('id', id);
  return { error: error?.message };
}
