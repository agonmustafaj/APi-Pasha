import nodemailer from "nodemailer";

export async function sendGmailSmtp({ user, pass, from, to, subject, text, html }) {
  const transporter = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user, pass },
  });

  await transporter.sendMail({
    from: `APIPASHA <${from}>`,
    to,
    subject,
    text,
    html,
  });
}
