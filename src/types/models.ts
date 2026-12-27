export interface InvitedEmail {
  email: string;
  invited_by: string | null;
  invite_token: string | null;
  status: 'pending' | 'active';
  full_name: string | null;
  created_at: string;
}

export interface MovieSchedule {
  day: 'today' | 'tomorrow' | 'weekend';
  time: string;
  label: string;
}

export interface MovieEventRow {
  id: string;
  title: string;
  genre: string;
  host_name: string;
  host_email: string;
  is_community: boolean;
  description: string;
  poster_url: string;
  trailer_url: string;
  schedules: MovieSchedule[];
  created_at: string;
}

export interface ReservationRow {
  id: string;
  movie_id: string;
  showtime_label: string;
  seat_id: string;
  user_email: string;
  user_name: string;
  booking_ref: string;
  booked_at: string;
}
