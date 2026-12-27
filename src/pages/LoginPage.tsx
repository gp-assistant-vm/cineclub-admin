import { useState, type FormEvent } from 'react';
import { ShieldCheck } from 'lucide-react';
import { Button, Card, StatusStamp, Text, TextInput } from '~/components';
import { setStoredAdmin, verifyAdminEmail } from '~/services/adminApi';

export const LoginPage = ({ onLogin }: { onLogin: (email: string) => void }) => {
  const [email, setEmail] = useState('josegibranpolonsky@outlook.es');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    const res = await verifyAdminEmail(email);
    setLoading(false);
    if (!res.ok) {
      setError(res.error || 'Access denied.');
      return;
    }
    const clean = email.trim().toLowerCase();
    setStoredAdmin(clean);
    onLogin(clean);
  };

  return (
    <div className="cc-login-wrap">
      <Card elevated style={{ width: '100%', maxWidth: '420px', padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px' }}>
          <Text variant="h2">CineClub Admin</Text>
          <StatusStamp label="SUPABASE LIVE" tone="sage" />
        </div>
        <Text variant="eyebrow" accent style={{ marginBottom: '4px' }}>
          OPERATOR CONSOLE
        </Text>
        <Text variant="h1" style={{ marginBottom: '8px' }}>
          Admin Sign In
        </Text>
        <Text variant="body" muted style={{ marginBottom: '18px' }}>
          Manage invited emails, movie events, and live seat reservations.
        </Text>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
          <TextInput
            label="Admin Email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="josegibranpolonsky@outlook.es"
          />
          {error && <div className="cc-error-box">{error}</div>}
          <Button
            type="submit"
            title={loading ? 'Verifying...' : 'Open Admin Panel'}
            fullWidth
            disabled={loading}
            icon={<ShieldCheck size={17} />}
          />
        </form>
      </Card>
    </div>
  );
};
