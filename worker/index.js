import { sendGmailSmtp } from "./gmail-smtp.js";
import { handleOrderEmail, ORDER_EMAIL_PATH } from "./order-email.js";

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if (url.pathname === ORDER_EMAIL_PATH) {
      const origin = request.headers.get("Origin");
      if (origin) {
        try {
          if (new URL(origin).host !== url.host) {
            return json(403, { ok: false, error: "forbidden", message: "Kërkesa nuk lejohet." });
          }
        } catch {
          return json(403, { ok: false, error: "forbidden", message: "Kërkesa nuk lejohet." });
        }
      }
      return handleOrderEmail(request, env, sendGmailSmtp);
    }

    if (url.pathname.startsWith("/api/")) {
      return json(404, { ok: false, error: "not_found", message: "Not found" });
    }

    if (env.ASSETS) return env.ASSETS.fetch(request);
    return new Response("Not found", { status: 404 });
  },
};
