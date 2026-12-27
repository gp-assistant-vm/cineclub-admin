import { useState, type FormEvent } from 'react';
import { KeyRound, Mail } from 'lucide-react';
import { Button, Card, StatusStamp, Text, TextInput } from '~/components';
import { useI18n } from '~/i18n';
import { sendEmailViaResend, setStoredAdmin, verifyAdminEmail } from '~/services/adminApi';

export const LoginPage = ({ onLogin }: { onLogin: (email: string) => void }) => {
  const { lang, setLang, t } = useI18n();
  const [email, setEmail] = useState('josegibranpolonsky@outlook.es');
  const [otpSent, setOtpSent] = useState(false);
  const [expectedOtp, setExpectedOtp] = useState('');
  const [otpInput, setOtpInput] = useState('');
  const [info, setInfo] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSendOtp = async (e: FormEvent) => {
    e.preventDefault();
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
      subject: 'Código de Acceso CineClub Admin',
      html: `<p>Tu código de verificación de un solo uso es: <strong>${code}</strong></p>`,
    });
    setLoading(false);

    if (!mailRes.ok) {
      setError(`${mailRes.error}`);
      return;
    }
    setExpectedOtp(code);
    setOtpSent(true);
    setInfo(t('login.otpSentInfo', { email: email.trim().toLowerCase() }));
  };

  const handleVerifyOtp = (e: FormEvent) => {
    e.preventDefault();
    if (otpInput.trim() !== expectedOtp) {
      setError(t('login.wrongOtp'));
      return;
    }
    const clean = email.trim().toLowerCase();
    setStoredAdmin(clean);
    onLogin(clean);
  };

  return (
    <div className="cc-login-wrap">
      <Card elevated style={{ width: '100%', maxWidth: '420px', padding: '24px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '12px', gap: '8px' }}>
          <Text variant="h2">{t('admin.title')}</Text>
          <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
            <button
              type="button"
              className="cc-filter-pill"
              style={{ padding: '3px 8px', fontSize: '0.7rem' }}
              onClick={() => setLang(lang === 'es' ? 'en' : 'es')}
            >
              {lang.toUpperCase()}
            </button>
            <StatusStamp label={t('login.badge')} tone="sage" />
          </div>
        </div>
        <Text variant="eyebrow" accent style={{ marginBottom: '4px' }}>
          {t('login.eyebrow')}
        </Text>
        <Text variant="h1" style={{ marginBottom: '8px' }}>
          {t('login.title')}
        </Text>
        <Text variant="body" muted style={{ marginBottom: '18px' }}>
          {t('login.subtitle')}
        </Text>

        {info && (
          <div style={{ marginBottom: '12px' }}>
            <StatusStamp label={info} tone="sage" />
          </div>
        )}

        {!otpSent ? (
          <form onSubmit={handleSendOtp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <TextInput
              label={t('login.emailLabel')}
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="josegibranpolonsky@outlook.es"
            />
            {error && <div className="cc-error-box">{error}</div>}
            <Button
              type="submit"
              title={loading ? t('login.sendingOtp') : t('login.sendOtpBtn')}
              fullWidth
              disabled={loading}
              icon={<Mail size={17} />}
            />
          </form>
        ) : (
          <form onSubmit={handleVerifyOtp} style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
            <TextInput
              label={t('login.enterOtpLabel')}
              type="text"
              required
              value={otpInput}
              onChange={(e) => setOtpInput(e.target.value)}
              placeholder="123456"
            />
            {error && <div className="cc-error-box">{error}</div>}
            <Button type="submit" title={t('login.verifyBtn')} fullWidth icon={<KeyRound size={17} />} />
            <Button
              type="button"
              variant="ghost"
              size="s"
              title={t('login.backBtn')}
              fullWidth
              onClick={() => {
                setOtpSent(false);
                setOtpInput('');
                setError('');
              }}
            />
          </form>
        )}
      </Card>
    </div>
  );
};
