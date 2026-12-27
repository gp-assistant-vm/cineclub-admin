import { useCallback, useEffect, useState, type FormEvent } from 'react';
import {
  Copy,
  Film,
  LogOut,
  Mail,
  Pencil,
  Plus,
  RefreshCw,
  Ticket,
  Trash2,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  BottomSheetModal,
  Button,
  Card,
  Page,
  SpinnerScreen,
  StatusStamp,
  Text,
  TextInput,
} from '~/components';
import {
  addInviteEmail,
  createMovie,
  deleteMovie,
  deleteReservation,
  enrichMovieMedia,
  listInvitedEmails,
  listMovies,
  listReservations,
  removeInviteEmail,
  sendEmailViaResend,
  updateMovie,
} from '~/services/adminApi';
import type { InvitedEmail, MovieEventRow, ReservationRow } from '~/types';

type AdminTab = 'invites' | 'movies' | 'reservations';
const WEB_APP_URL = 'https://cineclub-web.vercel.app';

export const AdminDashboard = ({
  adminEmail,
  onLogout,
}: {
  adminEmail: string;
  onLogout: () => void;
}) => {
  const [tab, setTab] = useState<AdminTab>('invites');
  const [invites, setInvites] = useState<InvitedEmail[]>([]);
  const [movies, setMovies] = useState<MovieEventRow[]>([]);
  const [reservations, setReservations] = useState<ReservationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');

  const [newInviteEmail, setNewInviteEmail] = useState('');

  const [editingMovie, setEditingMovie] = useState<MovieEventRow | null>(null);
  const [movieModalOpen, setMovieModalOpen] = useState(false);
  const [mTitle, setMTitle] = useState('');
  const [mGenre, setMGenre] = useState('Action');
  const [mDesc, setMDesc] = useState('');
  const [mPoster, setMPoster] = useState('');
  const [mTime, setMTime] = useState('20:00');
  const [mDay, setMDay] = useState<'today' | 'tomorrow' | 'weekend'>('today');

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3800);
  };

  const refreshAll = useCallback(async () => {
    const [inv, mov, res] = await Promise.all([
      listInvitedEmails(),
      listMovies(),
      listReservations(),
    ]);
    setInvites(inv);
    setMovies(mov);
    setReservations(res);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshAll();
  }, [refreshAll]);

  const sendInviteEmail = async (email: string, inviteLink: string) => {
    const res = await sendEmailViaResend({
      to: email,
      subject: 'You are invited to CineClub!',
      html: `
        <h2>Welcome to CineClub</h2>
        <p>You have been invited to join CineClub movie screenings.</p>
        <p><a href="${inviteLink}">Click here to complete your profile and set your password</a></p>
        <p>Or paste this link: ${inviteLink}</p>
      `,
    });
    if (res.ok) {
      notify(`Invite email sent to ${email} via Resend!`);
    } else {
      notify(`Invite saved! Resend note: ${res.error}`);
    }
  };

  const handleAddInvite = async (e: FormEvent) => {
    e.preventDefault();
    if (!newInviteEmail.trim()) return;
    const clean = newInviteEmail.trim().toLowerCase();
    const { token, error } = await addInviteEmail(clean, adminEmail);
    if (error) {
      notify(`Error: ${error}`);
      return;
    }
    setNewInviteEmail('');
    await refreshAll();
    const inviteLink = token ? `${WEB_APP_URL}/?invite=${token}` : WEB_APP_URL;
    await sendInviteEmail(clean, inviteLink);
  };

  const openCreateMovie = () => {
    setEditingMovie(null);
    setMTitle('');
    setMGenre('Action');
    setMDesc('');
    setMPoster('');
    setMDay('today');
    setMTime('20:00');
    setMovieModalOpen(true);
  };

  const openEditMovie = (m: MovieEventRow) => {
    setEditingMovie(m);
    setMTitle(m.title);
    setMGenre(m.genre);
    setMDesc(m.description || '');
    setMPoster(m.poster_url);
    setMDay(m.schedules[0]?.day || 'today');
    setMTime(m.schedules[0]?.time || '20:00');
    setMovieModalOpen(true);
  };

  const handleSaveMovie = async (e: FormEvent) => {
    e.preventDefault();
    const dayPrefix = mDay === 'today' ? 'Today' : mDay === 'tomorrow' ? 'Tomorrow' : 'Weekend';
    const schedules = [{ day: mDay, time: mTime, label: `${dayPrefix} ${mTime}` }];

    const enriched = await enrichMovieMedia(mTitle.trim(), mPoster.trim());
    const finalPoster =
      enriched.posterUrl ||
      editingMovie?.poster_url ||
      'https://is1-ssl.mzstatic.com/image/thumb/Video125/v4/54/a7/d1/54a7d1e1-3e3f-9d90-2413-02f1098229d5/contsched.wryxhjzk.lsr/400x600bb.jpg';

    if (editingMovie) {
      const { error } = await updateMovie(editingMovie.id, {
        title: mTitle.trim(),
        genre: mGenre,
        description: mDesc.trim(),
        poster_url: finalPoster,
        trailer_url: enriched.trailerUrl || editingMovie.trailer_url || '',
        schedules,
      });
      if (error) return notify(`Error: ${error}`);
      notify(`Updated "${mTitle}" with media`);
    } else {
      const { error } = await createMovie({
        title: mTitle.trim(),
        genre: mGenre,
        description: mDesc.trim(),
        poster_url: finalPoster,
        trailer_url: enriched.trailerUrl,
        schedules,
        host_email: adminEmail,
      });
      if (error) return notify(`Error: ${error}`);
      notify(`Created "${mTitle}" with auto-enriched media`);
    }
    setMovieModalOpen(false);
    await refreshAll();
  };

  if (loading) return <SpinnerScreen message="Loading CineClub Admin..." />;

  const movieTitleById = new Map(movies.map((m) => [m.id, m.title]));

  return (
    <>
      <header className="admin-header">
        <div className="admin-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Film size={20} color="#f5c518" />
            <Text variant="h2">CineClub Admin</Text>
            <StatusStamp label="LIVE DB + RESEND" tone="sage" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <Button title="Refresh" size="s" variant="secondary" icon={<RefreshCw size={14} />} onClick={refreshAll} />
            <Button title="Sign Out" size="s" variant="ghost" icon={<LogOut size={14} />} onClick={onLogout} />
          </div>
        </div>
      </header>

      <Page>
        <div className="admin-stats-grid">
          <Card elevated>
            <Text variant="eyebrow" muted>Invited Users</Text>
            <Text variant="h1" accent style={{ marginTop: '4px' }}>{invites.length}</Text>
          </Card>
          <Card elevated>
            <Text variant="eyebrow" muted>Movie Events</Text>
            <Text variant="h1" accent style={{ marginTop: '4px' }}>{movies.length}</Text>
          </Card>
          <Card elevated>
            <Text variant="eyebrow" muted>Seat Reservations</Text>
            <Text variant="h1" accent style={{ marginTop: '4px' }}>{reservations.length}</Text>
          </Card>
        </div>

        <div className="admin-tabs">
          <button type="button" className={`cc-filter-pill ${tab === 'invites' ? 'active' : ''}`} onClick={() => setTab('invites')}>
            <Users size={14} /> Invites ({invites.length})
          </button>
          <button type="button" className={`cc-filter-pill ${tab === 'movies' ? 'active' : ''}`} onClick={() => setTab('movies')}>
            <Film size={14} /> Movies ({movies.length})
          </button>
          <button type="button" className={`cc-filter-pill ${tab === 'reservations' ? 'active' : ''}`} onClick={() => setTab('reservations')}>
            <Ticket size={14} /> Reservations ({reservations.length})
          </button>
        </div>

        {tab === 'invites' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Card>
              <form onSubmit={handleAddInvite} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <TextInput
                    label="Invite Email Address"
                    type="email"
                    required
                    placeholder="friend@example.com"
                    value={newInviteEmail}
                    onChange={(e) => setNewInviteEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" title="Invite & Send Email" icon={<UserPlus size={16} />} />
              </form>
            </Card>

            <div className="admin-list">
              {invites.map((inv) => {
                const inviteLink = inv.invite_token
                  ? `${WEB_APP_URL}/?invite=${inv.invite_token}`
                  : WEB_APP_URL;
                return (
                  <Card key={inv.email} elevated>
                    <div className="admin-row">
                      <div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <Text variant="h3">{inv.full_name || inv.email}</Text>
                          <StatusStamp
                            label={inv.status === 'active' ? 'ACTIVE' : 'PENDING'}
                            tone={inv.status === 'active' ? 'sage' : 'accent'}
                          />
                        </div>
                        <Text variant="caption" muted>
                          {inv.email} • Invited by {inv.invited_by || 'admin'}
                        </Text>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <Button
                          title="Copy Link"
                          size="s"
                          variant="secondary"
                          icon={<Copy size={14} />}
                          onClick={async () => {
                            await navigator.clipboard.writeText(inviteLink);
                            notify(`Copied invite link for ${inv.email}`);
                          }}
                        />
                        <Button
                          title="Send Email"
                          size="s"
                          variant="secondary"
                          icon={<Mail size={14} />}
                          onClick={() => sendInviteEmail(inv.email, inviteLink)}
                        />
                        <Button
                          title="Remove"
                          size="s"
                          variant="ghost"
                          icon={<Trash2 size={14} />}
                          onClick={async () => {
                            await removeInviteEmail(inv.email);
                            await refreshAll();
                            notify(`Removed ${inv.email}`);
                          }}
                        />
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          </div>
        )}

        {tab === 'movies' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <Button title="Add Movie Event" icon={<Plus size={16} />} onClick={openCreateMovie} />
            </div>

            <div className="admin-list">
              {movies.map((m) => (
                <Card key={m.id} elevated>
                  <div className="admin-row">
                    <div style={{ display: 'flex', gap: '12px', alignItems: 'center', minWidth: 0 }}>
                      <img src={m.poster_url} alt={m.title} className="admin-thumb" />
                      <div style={{ minWidth: 0 }}>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
                          <Text variant="h3">{m.title}</Text>
                          {m.trailer_url && <StatusStamp label="TRAILER READY" tone="sage" />}
                        </div>
                        <Text variant="caption" muted>
                          {m.genre} • {m.schedules.map((s) => s.label).join(', ')} • Host: {m.host_name}
                        </Text>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Button title="Edit" size="s" variant="secondary" icon={<Pencil size={14} />} onClick={() => openEditMovie(m)} />
                      <Button
                        title="Delete"
                        size="s"
                        variant="ghost"
                        icon={<Trash2 size={14} />}
                        onClick={async () => {
                          await deleteMovie(m.id);
                          await refreshAll();
                          notify(`Deleted "${m.title}"`);
                        }}
                      />
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {tab === 'reservations' && (
          <div className="admin-list">
            {reservations.length === 0 ? (
              <Card style={{ textAlign: 'center', padding: '28px' }}>
                <Text variant="body" muted>No seat reservations recorded yet.</Text>
              </Card>
            ) : (
              reservations.map((r) => (
                <Card key={r.id} elevated>
                  <div className="admin-row">
                    <div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <Text variant="h3">{movieTitleById.get(r.movie_id) || r.movie_id}</Text>
                        <StatusStamp label={`Seat ${r.seat_id}`} tone="accent" />
                        <StatusStamp label={r.booking_ref} tone="sage" />
                      </div>
                      <Text variant="caption" muted style={{ marginTop: '4px' }}>
                        {r.showtime_label} • {r.user_name} ({r.user_email})
                      </Text>
                    </div>
                    <Button
                      title="Release"
                      size="s"
                      variant="ghost"
                      icon={<Trash2 size={14} />}
                      onClick={async () => {
                        await deleteReservation(r.id);
                        await refreshAll();
                        notify(`Released seat ${r.seat_id}`);
                      }}
                    />
                  </div>
                </Card>
              ))
            )}
          </div>
        )}
      </Page>

      <BottomSheetModal
        open={movieModalOpen}
        onClose={() => setMovieModalOpen(false)}
        title={editingMovie ? 'Edit Movie Event' : 'Add Movie Event'}
        eyebrow="CATALOG MANAGEMENT"
      >
        <form onSubmit={handleSaveMovie} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <TextInput label="Title" required value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
          <div className="cc-two-col">
            <label className="cc-select-field">
              <span>Genre</span>
              <select value={mGenre} onChange={(e) => setMGenre(e.target.value)}>
                <option value="Action">Action</option>
                <option value="Sci-Fi">Sci-Fi</option>
                <option value="Drama">Drama</option>
                <option value="Comedy">Comedy</option>
                <option value="Thriller">Thriller</option>
                <option value="Animation">Animation</option>
                <option value="Horror">Horror</option>
              </select>
            </label>
            <label className="cc-select-field">
              <span>Day</span>
              <select value={mDay} onChange={(e) => setMDay(e.target.value as 'today' | 'tomorrow' | 'weekend')}>
                <option value="today">Today</option>
                <option value="tomorrow">Tomorrow</option>
                <option value="weekend">Weekend</option>
              </select>
            </label>
          </div>
          <TextInput label="Showtime (24h)" type="time" required value={mTime} onChange={(e) => setMTime(e.target.value)} />
          <TextInput label="Poster URL (optional — auto-enriched if blank)" type="url" value={mPoster} onChange={(e) => setMPoster(e.target.value)} placeholder="https://..." />
          <label className="cc-select-field">
            <span>Description</span>
            <textarea rows={2} value={mDesc} onChange={(e) => setMDesc(e.target.value)} />
          </label>
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button title="Cancel" variant="secondary" onClick={() => setMovieModalOpen(false)} />
            <Button type="submit" title="Save & Enrich Media" />
          </div>
        </form>
      </BottomSheetModal>

      {toast && <div className="cc-toast">{toast}</div>}
    </>
  );
};
