import { connect } from "cloudflare:sockets";

const SMTP_HOST = "smtp.gmail.com";
const SMTP_PORT = 465;
const encoder = new TextEncoder();
const decoder = new TextDecoder();

function encodeBase64(value) {
  const bytes = encoder.encode(value);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function encodeSubject(subject) {
  return `=?UTF-8?B?${encodeBase64(subject)}?=`;
}

function toCrlf(value) {
  return String(value || "").replace(/\r?\n/g, "\r\n");
}

function dotStuff(value) {
  return toCrlf(value)
    .split("\r\n")
    .map((line) => (line.startsWith(".") ? `.${line}` : line))
    .join("\r\n");
}

class SmtpSession {
  constructor(socket) {
    this.socket = socket;
    this.reader = socket.readable.getReader();
    this.writer = socket.writable.getWriter();
    this.buffer = "";
  }

  async readLine() {
    while (!this.buffer.includes("\r\n")) {
      const { value, done } = await this.reader.read();
      if (done) throw new Error("smtp_connection_closed");
      this.buffer += decoder.decode(value, { stream: true });
      if (this.buffer.length > 16_384) throw new Error("smtp_response_too_large");
    }
    const index = this.buffer.indexOf("\r\n");
    const line = this.buffer.slice(0, index);
    this.buffer = this.buffer.slice(index + 2);
    return line;
  }

  async readReply() {
    const lines = [];
    while (true) {
      const line = await this.readLine();
      lines.push(line);
      if (/^\d{3} /.test(line)) break;
      if (lines.length > 40) throw new Error("smtp_response_too_large");
    }
    return { code: Number(lines[lines.length - 1].slice(0, 3)), lines };
  }

  async command(text, expected) {
    await this.writer.write(encoder.encode(`${text}\r\n`));
    const reply = await this.readReply();
    if (!expected.includes(reply.code)) {
      throw new Error(`smtp_${reply.code}`);
    }
    return reply;
  }

  async close() {
    try {
      await this.writer.close();
    } catch {
      // The SMTP server may already have closed the socket.
    }
    try {
      await this.socket.close();
    } catch {
      // Ignore close failures after the mail attempt finishes.
    }
  }
}

function buildMime({ from, to, subject, text, html }) {
  const boundary = `apipasha-${crypto.randomUUID()}`;
  return [
    `From: APIPASHA <${from}>`,
    `To: ${to}`,
    `Subject: ${encodeSubject(subject)}`,
    "MIME-Version: 1.0",
    `Content-Type: multipart/alternative; boundary="${boundary}"`,
    "",
    `--${boundary}`,
    'Content-Type: text/plain; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    dotStuff(text),
    `--${boundary}`,
    'Content-Type: text/html; charset="UTF-8"',
    "Content-Transfer-Encoding: 8bit",
    "",
    dotStuff(html),
    `--${boundary}--`,
    "",
  ].join("\r\n");
}

export async function sendGmailSmtp({ user, pass, from, to, subject, text, html }) {
  const socket = connect({ hostname: SMTP_HOST, port: SMTP_PORT }, { secureTransport: "on" });
  await socket.opened;
  const session = new SmtpSession(socket);

  try {
    const greeting = await session.readReply();
    if (greeting.code !== 220) throw new Error(`smtp_${greeting.code}`);

    await session.command("EHLO api-pasha.workers.dev", [250]);
    await session.command("AUTH LOGIN", [334]);
    await session.command(encodeBase64(user), [334]);
    await session.command(encodeBase64(pass), [235]);
    await session.command(`MAIL FROM:<${from}>`, [250]);
    await session.command(`RCPT TO:<${to}>`, [250, 251]);
    await session.command("DATA", [354]);
    await session.writer.write(encoder.encode(`${buildMime({ from, to, subject, text, html })}\r\n.\r\n`));
    const accepted = await session.readReply();
    if (accepted.code !== 250) throw new Error(`smtp_${accepted.code}`);
    await session.command("QUIT", [221]);
  } finally {
    await session.close();
  }
}
