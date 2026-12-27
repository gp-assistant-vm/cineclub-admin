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
    .select('*')
    .order('created_at', { ascending: false });
  return (data || []) as InvitedEmail[];
}

export async function addInviteEmail(email: string, invitedBy: string): Promise<{ error?: string }> {
  const clean = email.trim().toLowerCase();
  const { error } = await supabase
    .from('invited_emails')
    .upsert({ email: clean, invited_by: invitedBy }, { onConflict: 'email' });
  return { error: error?.message };
}

export async function removeInviteEmail(email: string): Promise<{ error?: string }> {
  const { error } = await supabase.from('invited_emails').delete().eq('email', email);
  return { error: error?.message };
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
  patch: Partial<Pick<MovieEventRow, 'title' | 'genre' | 'description' | 'poster_url' | 'schedules'>>,
): Promise<{ error?: string }> {
  const { error } = await supabase.from('movie_events').update(patch).eq('id', id);
  return { error: error?.message };
}

export async function createMovie(params: {
  title: string;
  genre: string;
  description: string;
  poster_url: string;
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
