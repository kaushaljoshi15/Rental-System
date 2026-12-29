// src/lib/mail.ts
import nodemailer from "nodemailer"
import { Resend } from 'resend';
import { qstash } from './qstash';

// Initialize Resend with your API Key
const resend = process.env.RESEND_API_KEY?.trim() ? new Resend(process.env.RESEND_API_KEY) : null;

const sender = process.env.RESEND_FROM_EMAIL?.trim() || process.env.RESEND_FROM?.trim()
const escapeText = (value: string) => value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")

async function deliver(message: { to: string, subject: string, html: string }) {
  if (resend && sender) {
    const sent = await resend.emails.send({ ...message, from: sender })
    return Boolean(sent.data?.id && !sent.error)
  }
  const host = process.env.SMTP_HOST?.trim()
  const user = process.env.SMTP_USER?.trim()
  const pass = process.env.SMTP_PASS
  if (!host || !user || !pass?.trim()) return false
  const port = Number(process.env.SMTP_PORT || 587)
  const transport = nodemailer.createTransport({
    host, port, secure: port === 465, requireTLS: port !== 465,
    auth: { user, pass }, connectionTimeout: 10000, socketTimeout: 15000
  })
  const result = await transport.sendMail({ ...message, from: process.env.SMTP_FROM?.trim() || user })
  return result.accepted.length > 0
}

// Helper to get base URL
const getBaseUrl = () => process.env.NEXTAUTH_URL || 'http://localhost:3000';

// ==========================================
// 1. EMAIL VERIFICATION (For Registration)
// ==========================================
export async function sendVerificationEmailReal(
  email: string,
  token: string,
  name: string,
  role: string = 'CUSTOMER'
) {
  const confirmLink = `${getBaseUrl()}/verify-email?token=${encodeURIComponent(token)}`;

  // Role text logic
  const roleText = role === 'VENDOR' ? 'Vendor' : role === 'ADMIN' ? 'Administrator' : 'Customer';

  try {
    return await deliver({
      to: email,
      subject: `Verify your ${roleText} account`,
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #0f172a; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Welcome, ${escapeText(name)}!</h1>
          </div>
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
            <p>Thanks for joining as a <strong>${roleText}</strong>. Please verify your email to get started.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${confirmLink}" style="background-color: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold;">Verify Email</a>
            </div>
            <p style="font-size: 12px; color: #64748b;">Link expires in 24 hours. If you didn't create an account, ignore this.</p>
          </div>
        </body>
        </html>
      `
    });

  } catch {
    console.error("❌ Email failed:")
    return false;
  }
}

// ==========================================
// 2. PASSWORD RESET (For Forgot Password)
// ==========================================
export async function sendPasswordResetEmailReal(email: string, token: string) {
  const resetLink = `${getBaseUrl()}/reset-password?token=${encodeURIComponent(token)}`;


  try {
    return await deliver({
      to: email,
      subject: 'Reset your password',
      html: `
        <!DOCTYPE html>
        <html>
        <body style="font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px;">
          <div style="background-color: #0f172a; padding: 30px; text-align: center; border-radius: 8px 8px 0 0;">
            <h1 style="color: white; margin: 0; font-size: 24px;">Reset Password</h1>
          </div>
          <div style="background: #ffffff; padding: 30px; border: 1px solid #e2e8f0; border-top: none; border-radius: 0 0 8px 8px;">
            <p>You requested a password reset. Click the button below to choose a new password.</p>
            <div style="text-align: center; margin: 30px 0;">
              <a href="${resetLink}" style="background-color: #0f172a; color: #ffffff; text-decoration: none; padding: 12px 24px; border-radius: 6px; font-weight: bold;">Reset Password</a>
            </div>
            <p style="font-size: 12px; color: #64748b; word-break: break-all;">Or copy this link: ${resetLink}</p>
            <p style="font-size: 12px; color: #64748b; margin-top: 20px;">If you didn't ask for this, you can safely ignore this email.</p>
          </div>
        </body>
        </html>
      `
    });

  } catch {
    console.error("❌ Email failed:")
    return false;
  }
}

// ==========================================
// 3. QSTASH WRAPPER FUNCTIONS (Queue dispatchers)
// ==========================================
export async function sendVerificationEmail(
  email: string,
  token: string,
  name: string,
  role: string = 'CUSTOMER'
) {
  if (qstash && sender && resend && process.env.QSTASH_CURRENT_SIGNING_KEY?.trim() && process.env.QSTASH_NEXT_SIGNING_KEY?.trim() && getBaseUrl().startsWith("https://")) {
    try {
      await qstash.publishJSON({
        url: `${getBaseUrl()}/api/jobs/send-email`,
        body: { type: 'VERIFICATION', email, token, name, role },
      });
      return true;
    } catch {
      console.error("❌ QStash dispatch failed, falling back to inline email:")
    }
  }
  return sendVerificationEmailReal(email, token, name, role);
}

export async function sendPasswordResetEmail(email: string, token: string) {
  if (qstash && sender && resend && process.env.QSTASH_CURRENT_SIGNING_KEY?.trim() && process.env.QSTASH_NEXT_SIGNING_KEY?.trim() && getBaseUrl().startsWith("https://")) {
    try {
      await qstash.publishJSON({
        url: `${getBaseUrl()}/api/jobs/send-email`,
        body: { type: 'RESET_PASSWORD', email, token },
      });
      return true;
    } catch {
      console.error("❌ QStash dispatch failed, falling back to inline email:")
    }
  }
  return sendPasswordResetEmailReal(email, token);
}
