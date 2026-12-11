// Telegram alerts to the office group. Off when TELEGRAM_BOT_TOKEN / TELEGRAM_CHAT_ID are not set.
import { htmlEsc } from './lib.js';

export async function tellOffice(env, html) {
  if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) return false;
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id: env.TELEGRAM_CHAT_ID, parse_mode: 'HTML', text: html })
    });
    return r.ok;
  } catch {
    return false; // an alert must never break the job flow
  }
}
export const jobLine = (j) =>
  `<b>${htmlEsc(j.code)}</b> · ${htmlEsc(j.customer_name)} · ${htmlEsc(j.phone)}\n${htmlEsc(j.address)}`;
