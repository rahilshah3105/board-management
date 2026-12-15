import { format } from 'date-fns';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000/api';
const EMAILJS_SERVICE_ID = import.meta.env.VITE_EMAILJS_SERVICE_ID || '';
const EMAILJS_TEMPLATE_ID = import.meta.env.VITE_EMAILJS_TEMPLATE_ID || '';
const EMAILJS_PUBLIC_KEY = import.meta.env.VITE_EMAILJS_PUBLIC_KEY || '';

export function buildLostBallEmail({ player, ball }) {
  const qty = Number(ball?.quantity) || 1;
  const hasPrice = ball?.price !== null && ball?.price !== undefined && ball?.price !== '';
  const priceLine = hasPrice ? `₹${ball.price}` : 'Not specified';
  const dateLabel = ball?.date ? format(new Date(ball.date), 'dd MMM yyyy') : format(new Date(), 'dd MMM yyyy');
  const subject = `CCA Chintamani — Lost Ball Notice (${qty} ball${qty > 1 ? 's' : ''})`;
  const body = [
    `Hi ${player?.name || 'Player'},`,
    '',
    'A lost/damaged ball record has been logged under your name in CCA Chintamani:',
    `• Quantity: ${qty}`,
    `• Price: ${priceLine}`,
    `• Reason: ${ball?.reason || 'Not specified'}`,
    `• Date: ${dateLabel}`,
    ball?.description ? `• Notes: ${ball.description}` : '',
    '',
    'Please coordinate with the club admin for ball recovery or replacement.',
    '',
    '— CCA Chintamani Management',
  ].filter(Boolean).join('\n');

  return { subject, body };
}

export async function sendLostBallEmail({ player, ball }) {
  const email = String(player?.email || '').trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return {
      ok: false,
      mode: 'missing_email',
      message: `${player?.name || 'This player'} has no linked email ID. Add their email in the Players page first.`,
    };
  }

  const { subject, body } = buildLostBallEmail({ player, ball });

  // 1. Try Express backend email endpoint (Resend / Webhook if configured)
  try {
    const res = await fetch(`${API_URL}/notify-lost-ball`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        to: email,
        playerName: player?.name || '',
        quantity: ball?.quantity || 1,
        price: ball?.price ?? null,
        reason: ball?.reason || '',
        description: ball?.description || '',
        date: ball?.date || new Date().toISOString(),
      }),
    });
    if (res.ok) {
      const data = await res.json().catch(() => ({}));
      if (data?.sent) {
        return { ok: true, mode: 'server', message: `Email sent to ${player.name} (${email}).` };
      }
    }
  } catch {
    /* backend offline or unreachable on static host — fall through */
  }

  // 2. Try EmailJS REST API if configured via Vite env vars
  if (EMAILJS_SERVICE_ID && EMAILJS_TEMPLATE_ID && EMAILJS_PUBLIC_KEY) {
    try {
      const res = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          service_id: EMAILJS_SERVICE_ID,
          template_id: EMAILJS_TEMPLATE_ID,
          user_id: EMAILJS_PUBLIC_KEY,
          template_params: {
            to_email: email,
            to_name: player?.name || 'Player',
            subject,
            message: body,
            quantity: ball?.quantity || 1,
            price: ball?.price ?? '',
            reason: ball?.reason || '',
          },
        }),
      });
      if (res.ok) {
        return { ok: true, mode: 'emailjs', message: `Email sent to ${player.name} (${email}).` };
      }
    } catch {
      /* fall through to mailto */
    }
  }

  // 3. Universal mailto: fallback so it works 100% out of the box on Vercel
  const mailtoUrl = `mailto:${encodeURIComponent(email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  if (typeof window !== 'undefined') {
    window.open(mailtoUrl, '_blank', 'noopener,noreferrer');
  }
  return {
    ok: true,
    mode: 'mailto',
    mailtoUrl,
    message: `Opened email draft for ${player.name} (${email}).`,
  };
}
