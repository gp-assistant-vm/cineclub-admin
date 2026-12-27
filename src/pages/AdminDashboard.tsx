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
import { useI18n } from '~/i18n';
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
  const { lang, setLang, t } = useI18n();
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
  const todayIso = new Date().toISOString().split('T')[0];
  const [mDate, setMDate] = useState(todayIso);

  const toMinutes = (hhmm: string) => {
    const [h, m] = hhmm.split(':').map((n) => parseInt(n, 10) || 0);
    return h * 60 + m;
  };
  const pickedAdminDate = new Date(`${mDate}T12:00:00`);
  const adminDateLabel = pickedAdminDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
  const adminCandidateMins = toMinutes(mTime);
  let adminConflict: { title: string; time: string } | null = null;
  for (const m of movies) {
    if (m.id === editingMovie?.id) continue;
    for (const s of m.schedules) {
      const sameDay =
        (s as { date?: string }).date === mDate ||
        s.label.includes(adminDateLabel) ||
        (mDate === todayIso && s.day === 'today');
      if (sameDay && Math.abs(adminCandidateMins - toMinutes(s.time)) < 180) {
        adminConflict = { title: m.title, time: s.time };
        break;
      }
    }
    if (adminConflict) break;
  }
  const isAdminSlotTaken = Boolean(adminConflict);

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
      subject: 'CineClub Screening Invitation',
      html: `<p>Hola! Estás invitado a las funciones de CineClub.</p><p>Abre tu invitación: <a href="${inviteLink}">${inviteLink}</a></p>`,
    });
    if (res.ok) {
      notify(t('invites.sentToast', { email }));
    } else {
      notify(`Error: ${res.error}`);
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
    setMDate(todayIso);
    setMTime('20:00');
    setMovieModalOpen(true);
  };

  const openEditMovie = (m: MovieEventRow) => {
    setEditingMovie(m);
    setMTitle(m.title);
    setMGenre(m.genre);
    setMDesc(m.description || '');
    setMPoster(m.poster_url);
    setMDate(todayIso);
    setMTime(m.schedules[0]?.time || '20:00');
    setMovieModalOpen(true);
  };

  const handleSaveMovie = async (e: FormEvent) => {
    e.preventDefault();
    if (isAdminSlotTaken) return;
    const picked = new Date(`${mDate}T12:00:00`);
    const todayMid = new Date(`${todayIso}T12:00:00`);
    const diffDays = Math.round((picked.getTime() - todayMid.getTime()) / 86400000);
    const derivedDay: 'today' | 'tomorrow' | 'weekend' =
      diffDays <= 0 ? 'today' : diffDays === 1 ? 'tomorrow' : 'weekend';
    const dateLabel = picked.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const schedules = [{ day: derivedDay, date: mDate, time: mTime, label: `${dateLabel} ${mTime}` } as any];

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
      notify(`${mTitle} ✓`);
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
      notify(`${mTitle} ✓`);
    }
    setMovieModalOpen(false);
    await refreshAll();
  };

  if (loading) return <SpinnerScreen message={t('admin.loading')} />;

  const movieTitleById = new Map(movies.map((m) => [m.id, m.title]));

  return (
    <>
      <header className="admin-header">
        <div className="admin-header-inner">
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <Film size={20} color="#f5c518" />
            <Text variant="h2">{t('admin.title')}</Text>
            <StatusStamp label={t('admin.badge')} tone="sage" />
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <button
              type="button"
              className="cc-filter-pill"
              style={{ padding: '4px 9px', fontSize: '0.72rem' }}
              onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            >
              {lang.toUpperCase()}
            </button>
            <Button title={t('admin.refresh')} size="s" variant="secondary" icon={<RefreshCw size={14} />} onClick={refreshAll} />
            <Button title={t('admin.signOut')} size="s" variant="ghost" icon={<LogOut size={14} />} onClick={onLogout} />
          </div>
        </div>
      </header>

      <Page>
        <div className="admin-stats-grid">
          <Card elevated>
            <Text variant="eyebrow" muted>{t('stats.invites')}</Text>
            <Text variant="h1" accent style={{ marginTop: '4px' }}>{invites.length}</Text>
          </Card>
          <Card elevated>
            <Text variant="eyebrow" muted>{t('stats.movies')}</Text>
            <Text variant="h1" accent style={{ marginTop: '4px' }}>{movies.length}</Text>
          </Card>
          <Card elevated>
            <Text variant="eyebrow" muted>{t('stats.reservations')}</Text>
            <Text variant="h1" accent style={{ marginTop: '4px' }}>{reservations.length}</Text>
          </Card>
        </div>

        <div className="admin-tabs">
          <button type="button" className={`cc-filter-pill ${tab === 'invites' ? 'active' : ''}`} onClick={() => setTab('invites')}>
            <Users size={14} /> {t('tabs.invites')} ({invites.length})
          </button>
          <button type="button" className={`cc-filter-pill ${tab === 'movies' ? 'active' : ''}`} onClick={() => setTab('movies')}>
            <Film size={14} /> {t('tabs.movies')} ({movies.length})
          </button>
          <button type="button" className={`cc-filter-pill ${tab === 'reservations' ? 'active' : ''}`} onClick={() => setTab('reservations')}>
            <Ticket size={14} /> {t('tabs.reservations')} ({reservations.length})
          </button>
        </div>

        {tab === 'invites' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
            <Card>
              <form onSubmit={handleAddInvite} style={{ display: 'flex', gap: '10px', alignItems: 'flex-end', flexWrap: 'wrap' }}>
                <div style={{ flex: 1, minWidth: '220px' }}>
                  <TextInput
                    label={t('invites.label')}
                    type="email"
                    required
                    placeholder={t('invites.placeholder')}
                    value={newInviteEmail}
                    onChange={(e) => setNewInviteEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" title={t('invites.submitBtn')} icon={<UserPlus size={16} />} />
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
                            label={inv.status === 'active' ? t('invites.statusActive') : t('invites.statusPending')}
                            tone={inv.status === 'active' ? 'sage' : 'accent'}
                          />
                        </div>
                        <Text variant="caption" muted>
                          {inv.email} • {t('invites.invitedBy')} {inv.invited_by || 'admin'}
                        </Text>
                      </div>
                      <div style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                        <Button
                          title={t('invites.copyBtn')}
                          size="s"
                          variant="secondary"
                          icon={<Copy size={14} />}
                          onClick={async () => {
                            await navigator.clipboard.writeText(inviteLink);
                            notify(t('invites.copiedToast', { email: inv.email }));
                          }}
                        />
                        <Button
                          title={t('invites.sendEmailBtn')}
                          size="s"
                          variant="secondary"
                          icon={<Mail size={14} />}
                          onClick={() => sendInviteEmail(inv.email, inviteLink)}
                        />
                        <Button
                          title={t('invites.removeBtn')}
                          size="s"
                          variant="ghost"
                          icon={<Trash2 size={14} />}
                          onClick={async () => {
                            await removeInviteEmail(inv.email);
                            await refreshAll();
                            notify(t('invites.removedToast', { email: inv.email }));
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
              <Button title={t('movies.addBtn')} icon={<Plus size={16} />} onClick={openCreateMovie} />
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
                          {m.trailer_url && <StatusStamp label={t('movies.trailerReady')} tone="sage" />}
                        </div>
                        <Text variant="caption" muted>
                          {m.genre} • {m.schedules.map((s) => s.label).join(', ')} • {m.host_name}
                        </Text>
                      </div>
                    </div>
                    <div style={{ display: 'flex', gap: '6px' }}>
                      <Button title={t('movies.editBtn')} size="s" variant="secondary" icon={<Pencil size={14} />} onClick={() => openEditMovie(m)} />
                      <Button
                        title={t('movies.deleteBtn')}
                        size="s"
                        variant="ghost"
                        icon={<Trash2 size={14} />}
                        onClick={async () => {
                          await deleteMovie(m.id);
                          await refreshAll();
                          notify(`${m.title} ✓`);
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
                <Text variant="body" muted>{t('reservations.empty')}</Text>
              </Card>
            ) : (
              reservations.map((r) => (
                <Card key={r.id} elevated>
                  <div className="admin-row">
                    <div>
                      <div style={{ display: 'flex', gap: '8px', alignItems: 'center', flexWrap: 'wrap' }}>
                        <Text variant="h3">{movieTitleById.get(r.movie_id) || r.movie_id}</Text>
                        <StatusStamp label={`${t('reservations.seat')} ${r.seat_id}`} tone="accent" />
                        <StatusStamp label={r.booking_ref} tone="sage" />
                      </div>
                      <Text variant="caption" muted style={{ marginTop: '4px' }}>
                        {r.showtime_label} • {r.user_name} ({r.user_email})
                      </Text>
                    </div>
                    <Button
                      title={t('reservations.releaseBtn')}
                      size="s"
                      variant="ghost"
                      icon={<Trash2 size={14} />}
                      onClick={async () => {
                        await deleteReservation(r.id);
                        await refreshAll();
                        notify(`${r.seat_id} ✓`);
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
        title={editingMovie ? t('movies.modalEditTitle') : t('movies.modalAddTitle')}
        eyebrow={t('movies.modalEyebrow')}
      >
        <form onSubmit={handleSaveMovie} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <TextInput label={t('movies.fieldTitle')} required value={mTitle} onChange={(e) => setMTitle(e.target.value)} />
          <div className="cc-two-col">
            <label className="cc-select-field">
              <span>{t('movies.fieldGenre')}</span>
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
            <TextInput
              label={t('movies.fieldDay')}
              type="date"
              min={todayIso}
              required
              value={mDate}
              onChange={(e) => setMDate(e.target.value)}
            />
          </div>
          <TextInput label={t('movies.fieldTime')} type="time" required value={mTime} onChange={(e) => setMTime(e.target.value)} />
          <TextInput label={t('movies.fieldPoster')} type="url" value={mPoster} onChange={(e) => setMPoster(e.target.value)} placeholder="https://..." />
          <label className="cc-select-field">
            <span>{t('movies.fieldDesc')}</span>
            <textarea rows={2} value={mDesc} onChange={(e) => setMDesc(e.target.value)} />
          </label>
          {adminConflict && <div className="cc-error-box">{t('post.slotTaken', adminConflict)}</div>}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
            <Button title={t('movies.cancelBtn')} variant="secondary" onClick={() => setMovieModalOpen(false)} />
            <Button type="submit" title={t('movies.saveBtn')} disabled={isAdminSlotTaken} />
          </div>
        </form>
      </BottomSheetModal>

      {toast && <div className="cc-toast">{toast}</div>}
    </>
  );
};
