// notifications/email.js
// -----------------------------------------------------------------------
// Uses Brevo (https://brevo.com) HTTP API instead of Gmail SMTP, since
// Render's free tier blocks outbound SMTP ports (25, 465, 587).
// -----------------------------------------------------------------------

const fetch = require("node-fetch");

async function sendEmail({ to, subject, text, html }) {
  if (!to) throw new Error("No recipient email configured");

  const payload = {
    sender: {
      name: "Period Reminder",
      email: process.env.BREVO_SENDER_EMAIL,
    },
    to: [{ email: to }],
    subject,
    textContent: text,
  };

  if (html) {
    payload.htmlContent = html;
  }

  const res = await fetch("https://api.brevo.com/v3/smtp/email", {
    method: "POST",
    headers: {
      "api-key": process.env.BREVO_API_KEY,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Brevo API error (${res.status}): ${body}`);
  }
}

function baseEmailTemplate({ title, greeting, message, dateBadge, tips, footerNote, cta }) {
  const tipsHtml = tips
    ? `<div style="background:#fff0f5;border-left:4px solid #d63384;padding:16px 18px;border-radius:8px;margin:20px 0;">
        <p style="margin:0 0 8px 0;font-weight:600;color:#880e4f;">💡 Helpful reminders</p>
        <ul style="margin:0;padding-left:20px;color:#5d2e46;">${tips.map((t) => `<li style="margin-bottom:6px;">${t}</li>`).join("")}</ul>
      </div>`
    : "";

  const ctaHtml = cta
    ? `<div style="text-align:center;margin:24px 0;">
        <a href="${cta.url}" style="display:inline-block;background:#d63384;color:#ffffff;text-decoration:none;padding:14px 28px;border-radius:50px;font-weight:600;font-size:15px;box-shadow:0 4px 12px rgba(214,51,132,0.25);">${cta.label}</a>
      </div>`
    : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${title}</title>
</head>
<body style="margin:0;padding:0;background:#f8f9fa;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#333;">
  <table role="presentation" width="100%" cellspacing="0" cellpadding="0" border="0">
    <tr>
      <td align="center" style="padding:32px 16px;">
        <table role="presentation" width="100%" max-width="600" cellspacing="0" cellpadding="0" border="0" style="max-width:600px;background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 8px 30px rgba(0,0,0,0.06);">
          <tr>
            <td style="background:linear-gradient(135deg,#d63384 0%,#ff6fae 100%);padding:36px 32px;text-align:center;">
              <h1 style="margin:0;color:#ffffff;font-size:26px;font-weight:700;letter-spacing:-0.3px;">🌸 Period Reminder</h1>
              <p style="margin:8px 0 0 0;color:#ffe6f0;font-size:14px;">Gentle care, right on time</p>
            </td>
          </tr>
          <tr>
            <td style="padding:32px;">
              <p style="font-size:16px;line-height:1.6;margin:0 0 16px 0;">${greeting}</p>
              <p style="font-size:16px;line-height:1.6;margin:0 0 20px 0;">${message}</p>

              <div style="background:#fff5f8;border:1px solid #ffd6e5;border-radius:12px;padding:20px;text-align:center;margin:20px 0;">
                <p style="margin:0 0 6px 0;font-size:13px;color:#a9406b;text-transform:uppercase;letter-spacing:0.5px;font-weight:600;">Predicted period date</p>
                <p style="margin:0;font-size:28px;font-weight:700;color:#d63384;">${dateBadge.date}</p>
                <p style="margin:8px 0 0 0;font-size:15px;color:#7b3b58;">${dateBadge.label}</p>
              </div>

              ${tipsHtml}
              ${ctaHtml}

              <p style="font-size:14px;line-height:1.5;color:#666;margin:24px 0 0 0;">${footerNote}</p>
            </td>
          </tr>
          <tr>
            <td style="background:#f8f9fa;padding:20px 32px;text-align:center;border-top:1px solid #eee;">
              <p style="margin:0;font-size:12px;color:#888;">Sent with care by Period Reminder · <a href="mailto:${process.env.BREVO_SENDER_EMAIL}" style="color:#d63384;text-decoration:none;">${process.env.BREVO_SENDER_EMAIL}</a></p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

function buildUserEmail({ upcoming, dayPhrase, daysRemaining }) {
  const subject = daysRemaining === 0 ? "Anushka, your period is expected today 🌸" : `Anushka, your period is coming ${dayPhrase} 🌸`;
  const text = `Hi Anushka,\n\nYour predicted period is ${dayPhrase} (${upcoming}). Please stay prepared.\n\nHelpful reminders:\n- Keep pads/tampons/menstrual cup handy\n- Stay hydrated and rest well\n- Track any symptoms in the app\n\nSent with care by Period Reminder`;

  const html = baseEmailTemplate({
    title: subject,
    greeting: "Hi Anushka,",
    message: `Your next period is predicted to start <strong>${dayPhrase}</strong>. We’re sending a gentle reminder so you can stay prepared and comfortable.`,
    dateBadge: { date: upcoming, label: dayPhrase },
    tips: [
      "Keep pads, tampons, or your menstrual cup handy.",
      "Drink plenty of water and prioritize rest.",
      "Track any symptoms or mood changes in the app.",
    ],
    footerNote: "This is a gentle prediction based on your cycle history. Every body is different, so listen to yours. 💗",
  });

  return { subject, text, html };
}

function buildGuardianEmail({ upcoming, dayPhrase, daysRemaining }) {
  const subject = daysRemaining === 0 ? "Kittu, Anushka's period is expected today 🌸" : `Kittu, Anushka's period is coming ${dayPhrase} 🌸`;
  const text = `Hi Kittu,\n\nThis is a gentle heads-up from Period Reminder. Anushka's predicted period is ${dayPhrase} (${upcoming}).\n\nYou may want to check in, offer support, or make sure essentials are available.\n\nSent with care by Period Reminder`;

  const html = baseEmailTemplate({
    title: subject,
    greeting: "Hi Kittu,",
    message: `This is a gentle heads-up from <strong>Period Reminder</strong>. Anushka's predicted period is expected to start <strong>${dayPhrase}</strong>. You may want to check in, offer support, or make sure essentials are available.`,
    dateBadge: { date: upcoming, label: dayPhrase },
    tips: [
      "A quick check-in can mean a lot.",
      "Offer help with supplies, comfort food, or a warm drink.",
      "Respect privacy — this is shared only because you were added as a guardian.",
    ],
    footerNote: "Thank you for being a supportive presence for Anushka. 💗",
  });

  return { subject, text, html };
}

module.exports = { sendEmail, buildUserEmail, buildGuardianEmail };