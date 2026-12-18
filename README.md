# APIPASHA

Dyqan bletarie për APIPASHA SH.P.K. në Klinë, Kosovë.

## Nisja

```bash
npm install
cp .env.example .env
npm run dev
```

Hapni http://127.0.0.1:5173

Paneli i administratorit: http://127.0.0.1:5173/admin

## Konfigurimi

Vendosni vlerat reale në mjedis. Mos i ruani në git.

- `ADMIN_PASSWORD` — fjalëkalimi i panelit. Nëse mungon, dyqani punon dhe hyrja e adminit mbetet e mbyllur.
- `OWNER_EMAIL` — email-i i pronarit për porositë e reja.
- `WHATSAPP_NUMBER` — opsional. Nëse mungon, butoni i WhatsApp përdor numrin e konfirmuar +383 49 479 992.
- `SITE_URL` — domain-i publik.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — nevojiten që email-i i porosisë të dërgohet.
- `SESSION_SECRET` — sekreti i sesionit të adminit.

Telefonat janë 049 479 992 dhe 044 221 586. WhatsApp është +383 49 479 992. Facebook dhe Instagram: `apipasha_honey`.

Porositë ruhen në `data/apipasha.db`. Pagesa është vetëm para në dorëzim.
