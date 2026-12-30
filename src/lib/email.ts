import "server-only";

/**
 * Transactional email (PRD §12.6).
 * - With RESEND_API_KEY set: sends through the Resend HTTP API.
 * - Without it (local dev): prints the email to the server console, so codes and
 *   links can be copied from the terminal running `pnpm dev`.
 *
 * Callers should not await delivery inside auth flows (timing-attack safety);
 * failures are logged, never thrown back to the user.
 */

type Email = { to: string; subject: string; text: string; html?: string };

export async function sendEmail(email: Email): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM ?? "VicSmart <no-reply@vicsmart.studio>";

  if (!apiKey) {
    if (process.env.NODE_ENV === "production") {
      console.error("[email] RESEND_API_KEY missing in production; email not sent:", email.subject);
      return;
    }
    console.info(
      `\n┌─ [dev email] ─────────────────────────────\n│ To:      ${email.to}\n│ Subject: ${email.subject}\n│\n${email.text
        .split("\n")
        .map((l) => `│ ${l}`)
        .join("\n")}\n└───────────────────────────────────────────\n`,
    );
    return;
  }

  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        from,
        to: email.to,
        subject: email.subject,
        text: email.text,
        html: email.html,
      }),
    });
    if (!res.ok) console.error("[email] Resend error", res.status, await res.text());
  } catch (err) {
    console.error("[email] send failed", err);
  }
}

/* ------------------------------------------------------------------ Templates */

const signature = "\n\n— Victor, VicSmart Studio";

export const emailTemplates = {
  verifyEmail: (otp: string) => ({
    subject: `${otp} is your VicSmart verification code`,
    text: `Your verification code is: ${otp}\n\nIt expires in 10 minutes. If you didn't create a VicSmart account, you can ignore this email.${signature}`,
  }),
  resetPassword: (url: string) => ({
    subject: "Reset your VicSmart password",
    text: `Someone (hopefully you) asked to reset your VicSmart password.\n\nChoose a new password here (link expires in 1 hour):\n${url}\n\nIf you didn't ask for this, you can ignore this email. Your password won't change.${signature}`,
  }),
  changeEmailCode: (otp: string) => ({
    subject: `${otp} is your code to confirm your new email`,
    text: `Enter this code in VicSmart to make this your account email: ${otp}\n\nIt expires in 10 minutes. If you didn't ask to change your email, you can ignore this message.${signature}`,
  }),
  emailChanged: (newEmail: string) => ({
    subject: "Your VicSmart email was changed",
    text: `The email on your VicSmart account was changed to ${newEmail}. Future emails will go there.\n\nIf this wasn't you, contact victor@vicsmart.studio right away.${signature}`,
  }),
  backupCodesRegenerated: () => ({
    subject: "New VicSmart backup codes were created",
    text: `New two-factor backup codes were just created for your VicSmart studio account. Your old codes no longer work.\n\nIf this wasn't you, change your password right away.${signature}`,
  }),
  passwordChangeCode: (code: string) => ({
    subject: `${code} is your code to change your VicSmart password`,
    text: `Someone (hopefully you) asked to change your VicSmart password. Enter this code to confirm: ${code}\n\nIt expires in 10 minutes. If this wasn't you, don't share the code: your password stays the same, and you should change it soon.${signature}`,
  }),
  passwordChanged: (otherDevicesSignedOut = true) => ({
    subject: "Your VicSmart password was changed",
    text: `Your VicSmart password was just changed${otherDevicesSignedOut ? " and other devices were signed out" : ""}.\n\nIf this wasn't you, reset your password immediately and contact victor@vicsmart.studio.${signature}`,
  }),
};
