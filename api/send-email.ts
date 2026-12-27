export default async function handler(req: any, res: any) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const { to, subject, html } = req.body || {};
  if (!to || !subject || !html) {
    return res.status(400).json({ error: 'Missing to, subject, or html' });
  }

  const gmailWebAppUrl = process.env.GMAIL_WEBAPP_URL;
  if (gmailWebAppUrl) {
    try {
      const r = await fetch(gmailWebAppUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to, subject, html }),
      });
      const text = await r.text();
      if (!r.ok) {
        return res.status(r.status).json({ error: text || 'Gmail mailer error' });
      }
      return res.status(200).json({ ok: true, provider: 'gmail' });
    } catch (err: any) {
      return res.status(500).json({ error: err?.message || 'Failed to send via Gmail' });
    }
  }

  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    return res.status(500).json({ error: 'No email provider configured' });
  }

  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'CineClub <onboarding@resend.dev>',
        to: [to],
        subject,
        html,
      }),
    });
    const data = await r.json();
    if (!r.ok) {
      return res.status(r.status).json({ error: data.message || 'Resend error', details: data });
    }
    return res.status(200).json({ ok: true, id: data.id, provider: 'resend' });
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to send email' });
  }
}
