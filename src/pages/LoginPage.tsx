import { useState, type FormEvent } from 'react';
import { KeyRound, Mail, ShieldCheck } from 'lucide-react';
import { Button, Card, StatusStamp, Text, TextInput } from '~/components';
import { sendEmailViaResend, setStoredAdmin, verifyAdminEmail } from '~/services/adminApi';

export const LoginPage = ({ onLogin }: { onLogin: (email: string) => void }) => {
  const [email, setEmail] = useState('josegibranpolonsky@outlook.es');
  const [otpSent, setOtpSent] = useState(false);
  const [expectedOtp, setExpectedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleDirectSignIn = async (e: FormEvent) => {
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

  const handleSendOtp = async () => {
    setError('');
    setInfo('');
    setLoading(true);
    const check = await verifyAdminEmail(email);
    if (!check.ok) {
      setLoading(false);
      setError(check.error || 'Access denied.');
      return;
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    const mailRes = await sendEmailViaResend({
      to: email.trim().toLowerCase(),
      subject: 'Your CineClub Admin 1-Time Code',
      html: `<p>Your 1-time CineClub Admin verification code is: <strong>${code}</strong></p>`,
    });
    setLoading(false);

    if (!mailRes.ok) {
      setError(`Resend: ${mailRes.error}`);
      return;
    }
    setExpectedOtp(code);
    setOtpSent(true);
    setInfo(`1-time code sent to ${email.trim().toLowerCase()} via Resend!`);
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== expectedOtp) {
      setError('Incorrect 1-time code.');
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
          <StatusStamp label="SUPABASE + RESEND" tone="sage" />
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

        {info && (
          <div style={{ marginBottom: '12px' }}>
            <StatusStamp label={info} tone="sage" />
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleDirectSignIn} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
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
            <Button
              type="button"
              variant="secondary"
              size="s"
              title="Send 1-Time OTP via Resend"
              fullWidth
              disabled={loading}
              onClick={handleSendOtp}
              icon={<Mail size={15} />}
            />
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <TextInput
              label="Enter 6-Digit Email Code"
              type="text"
              required
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="123456"
            />
            {error && <div className="cc-error-box">{error}</div>}
            <Button type="submit" title="Verify & Enter" fullWidth icon={<KeyRound size={17} />} />
            <Button
              type="button"
              variant="ghost"
              size="s"
              title="Back"
              fullWidth
              onClick={() => {
                setOtpSent(false);
                setError('');
              }}
            />
          </form>
        )}
      </Card>
    </div>
  );
};
