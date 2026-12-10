// email.ts — src/lib/email.ts
// Sends customer emails through Resend (free tier). Fail-open: a failed email never blocks a booking.
import "server-only";
import { BUSINESS } from "@/config/business";

export const emailEnabled = () => Boolean(process.env.RESEND_API_KEY && process.env.EMAIL_FROM);

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const linkify = (s: string) => s.replace(/(https?:\/\/[^\s]+)/g, '<a href="$1" style="color:#0f5e57">$1</a>');

function html(subject: string, text: string): string {
  const [hi, ...rest] = text.split("\n");
  const body = rest.map((l) => `<p style="margin:0 0 8px">${linkify(esc(l))}</p>`).join("");
  return `<!doctype html><html><body style="margin:0;background:#f4f0e8;font-family:Arial,Helvetica,sans-serif;color:#12181d">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#ffffff;border-radius:14px;overflow:hidden">
<tr><td style="background:#0d1b1e;padding:18px 24px"><span style="color:#f6f2ea;font-size:22px;font-family:Georgia,serif">${esc(BUSINESS.name)}</span></td></tr>
<tr><td style="padding:24px;font-size:15px;line-height:1.5">
<p style="margin:0 0 14px;font-weight:bold">${esc(hi)}</p>${body}
</td></tr>
<tr><td style="padding:0 24px 22px;font-size:12px;color:#5b666e">${esc(BUSINESS.name)} · ${esc(BUSINESS.phoneDisplay)} · ${esc(BUSINESS.domain)}</td></tr>
</table></td></tr></table></body></html>`;
}

export async function sendEmail(to: string | null | undefined, msg: { subject: string; text: string }): Promise<void> {
  if (!to || !emailEnabled()) return;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [to],
        reply_to: process.env.EMAIL_REPLY_TO || undefined,
        subject: msg.subject,
        text: msg.text,
        html: html(msg.subject, msg.text),
      }),
    });
    if (!res.ok) console.error("[email] failed", res.status, await res.text().catch(() => ""));
  } catch (e) {
    console.error("[email] failed", e);
  }
}

/** Emails A.T. (OWNER_EMAIL, or EMAIL_REPLY_TO if not set). Fail-open. */
export async function emailOwner(subject: string, text: string): Promise<void> {
  const to = process.env.OWNER_EMAIL || process.env.EMAIL_REPLY_TO;
  await sendEmail(to, { subject, text: `A.T.,\n${text}` });
}
