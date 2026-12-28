/**
 * Email Delivery Service for CampusFind OTP Verification.
 *
 * Supported providers (checked in order):
 * 1. Resend HTTPS API (zero extra dependency, built-in fetch):
 *    Set RESEND_API_KEY and EMAIL_FROM
 * 2. SMTP via nodemailer (optional dependency):
 *    Set SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, EMAIL_FROM
 * 3. Explicit Local Dev Mode ONLY (NODE_ENV !== 'production' && OTP_DEV_MODE === 'true'):
 *    Logs code to server console only (never returned in HTTP response).
 *
 * Fails closed in production if no provider is configured.
 */

function buildOtpEmailContent({ code, purpose, expiresMinutes }) {
  const actionLabel = purpose === 'found' ? 'Found Item Registration' : 'Lost Item Report';
  const subject = `Your CampusFind verification code: ${code}`;

  const text = [
    `CampusFind — ${actionLabel}`,
    '',
    `Your verification code is: ${code}`,
    '',
    `This code expires in ${expiresMinutes} minutes and can only be used once.`,
    'Do not share this code with anyone.',
    '',
    'If you did not request this code, you can safely ignore this email.',
  ].join('\n');

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; background: #fcf9f1; border: 1px solid #d7ded2; border-top: 4px solid #1e594f; border-radius: 10px; padding: 28px;">
    <p style="font-family: monospace; font-size: 11px; letter-spacing: 0.08em; color: #7c4b10; margin: 0 0 6px;">CAMPUSFIND &middot; ${actionLabel.toUpperCase()}</p>
    <h1 style="font-family: Georgia, serif; font-size: 22px; color: #1a2822; margin: 0 0 12px;">Verify your email</h1>
    <p style="font-size: 14px; color: #435249; line-height: 1.5; margin: 0 0 20px;">
      Enter the one-time code below to submit your ${actionLabel.toLowerCase()}. It expires in <strong>${expiresMinutes} minutes</strong>.
    </p>
    <div style="background: #1d2d27; color: #fffef9; text-align: center; padding: 16px; border-radius: 8px; font-family: monospace; font-size: 28px; letter-spacing: 0.28em; font-weight: 700; margin-bottom: 18px;">
      ${code}
    </div>
    <p style="font-size: 12px; color: #526158; line-height: 1.5; margin: 0;">
      Never share this code. If you didn&rsquo;t request it, you can ignore this message.
    </p>
  </div>`;

  return { subject, text, html };
}

async function sendViaResend({ to, subject, text, html }) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) {
    throw new Error('RESEND_NOT_CONFIGURED');
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ from, to: [to], subject, text, html }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${errText.slice(0, 120)}`);
  }

  return { provider: 'resend' };
}

async function sendViaSmtp({ to, subject, text, html }) {
  let nodemailer;
  try {
    nodemailer = require('nodemailer');
  } catch {
    throw new Error('NODEMAILER_NOT_INSTALLED');
  }

  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const secure = process.env.SMTP_SECURE === 'true' || port === 465;

  const transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port,
    secure,
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  await transporter.sendMail({
    from: process.env.EMAIL_FROM || process.env.SMTP_USER,
    to,
    subject,
    text,
    html,
  });

  return { provider: 'smtp' };
}

function isEmailProviderConfigured() {
  if (process.env.RESEND_API_KEY && process.env.EMAIL_FROM) return 'resend';
  if (process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS) return 'smtp';
  if (process.env.NODE_ENV !== 'production' && process.env.OTP_DEV_MODE === 'true') return 'dev_console';
  return null;
}

function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const STATUS_EMAIL_COPY = {
  potential_match: {
    subjectPrefix: 'Potential Match Found',
    headline: 'A potential match was found',
    body: 'Campus staff have identified a found item that may match your lost item report. Please check with the Lost & Found desk to help confirm ownership.',
  },
  awaiting_verification: {
    subjectPrefix: 'Verification Required',
    headline: 'Ownership verification needed',
    body: 'Your lost item case is awaiting ownership verification. Please visit or contact the Campus Lost & Found desk with your student ID and proof of ownership.',
  },
  ready_for_handover: {
    subjectPrefix: 'Ready for Handover',
    headline: 'Your item is ready for pickup',
    body: 'Your lost item has been matched and verified. Please visit the Campus Lost & Found desk with your student ID to collect it.',
  },
};

function buildCaseStatusEmailContent({ recipientName, referenceNumber, itemName, status }) {
  const meta = STATUS_EMAIL_COPY[status] || {
    subjectPrefix: 'Case Update',
    headline: 'Your case status was updated',
    body: 'There is an update on your lost item report. Please check with the Campus Lost & Found desk.',
  };
  const refLabel = referenceNumber || 'your case';
  const itemLabel = itemName || 'your reported item';
  const subject = `CampusFind — ${meta.subjectPrefix} (${refLabel})`;

  const text = [
    `Hello ${recipientName || 'Student'},`,
    '',
    `${meta.headline} for "${itemLabel}" (${refLabel}).`,
    '',
    meta.body,
    '',
    'This is an automated message from CampusFind.',
  ].join('\n');

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #fcf9f1; border: 1px solid #d7ded2; border-top: 4px solid #1e594f; border-radius: 10px; padding: 28px;">
    <p style="font-family: monospace; font-size: 11px; letter-spacing: 0.08em; color: #7c4b10; margin: 0 0 6px;">CAMPUSFIND &middot; ${escapeHtml(refLabel)}</p>
    <h1 style="font-family: Georgia, serif; font-size: 22px; color: #1a2822; margin: 0 0 12px;">${escapeHtml(meta.headline)}</h1>
    <p style="font-size: 14px; color: #435249; line-height: 1.5; margin: 0 0 12px;">
      Hello ${escapeHtml(recipientName || 'Student')},
    </p>
    <p style="font-size: 14px; color: #435249; line-height: 1.5; margin: 0 0 14px;">
      Regarding <strong>${escapeHtml(itemLabel)}</strong> (${escapeHtml(refLabel)}): ${escapeHtml(meta.body)}
    </p>
    <p style="font-size: 12px; color: #526158; line-height: 1.5; margin: 0;">
      Please bring your student ID when visiting the Campus Lost &amp; Found desk.
    </p>
  </div>`;

  return { subject, text, html };
}

function buildCaseResolvedEmailContent({ recipientName, referenceNumber, itemName, resolvedCategory }) {
  const refLabel = referenceNumber || 'your case';
  const itemLabel = itemName || 'your reported item';
  const subject = `CampusFind — Item Matched & Case Resolved (${refLabel})`;

  const text = [
    `Hello ${recipientName || 'Student'},`,
    '',
    `Your lost item report for "${itemLabel}" (${refLabel}${resolvedCategory ? `, ${resolvedCategory}` : ''}) has been matched and marked as resolved.`,
    '',
    'In accordance with CampusFind privacy policy, your personal report details and uploaded photos have been permanently purged.',
    '',
    'Thank you for using CampusFind.',
  ].join('\n');

  const html = `
  <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 520px; margin: 0 auto; background: #fcf9f1; border: 1px solid #d7ded2; border-top: 4px solid #1e594f; border-radius: 10px; padding: 28px;">
    <p style="font-family: monospace; font-size: 11px; letter-spacing: 0.08em; color: #7c4b10; margin: 0 0 6px;">CAMPUSFIND &middot; ${escapeHtml(refLabel)}</p>
    <h1 style="font-family: Georgia, serif; font-size: 22px; color: #1a2822; margin: 0 0 12px;">Case resolved</h1>
    <p style="font-size: 14px; color: #435249; line-height: 1.5; margin: 0 0 12px;">
      Hello ${escapeHtml(recipientName || 'Student')},
    </p>
    <p style="font-size: 14px; color: #435249; line-height: 1.5; margin: 0 0 14px;">
      Your lost item report for <strong>${escapeHtml(itemLabel)}</strong> (${escapeHtml(refLabel)}) has been matched and resolved.
    </p>
    <p style="font-size: 12px; color: #526158; line-height: 1.5; margin: 0;">
      In accordance with CampusFind&rsquo;s privacy guarantee, your personal report details and uploaded photos have been permanently deleted.
    </p>
  </div>`;

  return { subject, text, html };
}

async function sendEmail({ to, subject, text, html, devLabel = 'EMAIL' }) {
  const provider = isEmailProviderConfigured();
  if (!provider) {
    const err = new Error('Email verification service is not configured.');
    err.code = 'EMAIL_NOT_CONFIGURED';
    throw err;
  }

  if (provider === 'resend') {
    return sendViaResend({ to, subject, text, html });
  }

  if (provider === 'smtp') {
    return sendViaSmtp({ to, subject, text, html });
  }

  console.log(`[OTP_DEV_MODE] ${devLabel} for ${to}: ${subject}`);
  return { provider: 'dev_console' };
}

async function sendOtpEmail({ to, code, purpose, expiresMinutes = 10 }) {
  const content = buildOtpEmailContent({ code, purpose, expiresMinutes });
  return sendEmail({
    to,
    ...content,
    devLabel: `${purpose.toUpperCase()} OTP (${code}, expires in ${expiresMinutes}m)`,
  });
}

async function sendCaseStatusNotificationEmail({ to, recipientName, referenceNumber, itemName, status }) {
  if (!to || !STATUS_EMAIL_COPY[status] || !isEmailProviderConfigured()) {
    return { sent: false, reason: 'skipped' };
  }
  const content = buildCaseStatusEmailContent({ recipientName, referenceNumber, itemName, status });
  const result = await sendEmail({
    to,
    ...content,
    devLabel: `CASE_STATUS(${status})`,
  });
  return { sent: true, ...result };
}

async function sendCaseResolvedNotificationEmail({ to, recipientName, referenceNumber, itemName, resolvedCategory }) {
  if (!to || !isEmailProviderConfigured()) {
    return { sent: false, reason: 'skipped' };
  }
  const content = buildCaseResolvedEmailContent({ recipientName, referenceNumber, itemName, resolvedCategory });
  const result = await sendEmail({
    to,
    ...content,
    devLabel: 'CASE_RESOLVED',
  });
  return { sent: true, ...result };
}

module.exports = {
  sendOtpEmail,
  sendCaseStatusNotificationEmail,
  sendCaseResolvedNotificationEmail,
  isEmailProviderConfigured,
  buildOtpEmailContent,
  buildCaseStatusEmailContent,
  buildCaseResolvedEmailContent,
};

