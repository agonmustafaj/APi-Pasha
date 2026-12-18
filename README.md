# APIPASHA

Dyqan bletarie për APIPASHA SH.P.K. në Klinë, Kosovë.

## Nisja

```bash
npm install
cp .env.example .env
npm run dev
```

Hapni http://127.0.0.1:5173

## Konfigurimi

Vendosni vlerat reale në mjedis. Mos i ruani në git.

- `OWNER_EMAIL` — email-i i pronarit për porositë e reja. Pronari nuk e ka dhënë ende.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — nevojiten që email-i i porosisë të dërgohet. Email-i përmban të dhënat e porosisë dhe fotot e produkteve.
- `WHATSAPP_NUMBER` — opsional. Nëse mungon, biseda përdor +383 49 479 992.
- `SITE_URL` — domain-i publik.

Pas porosisë, faqja hap WhatsApp te +383 49 479 992 me tekstin e porosisë. Nuk duhet llogari WhatsApp Business dhe nuk duhet `WHATSAPP_TOKEN`. Lidhja e WhatsApp nuk mund të bashkëngjisë foto. Fotot mbeten në konfirmim dhe në email.

Nëse email-i nuk mund të dërgohet, porosia ruhet dhe mungesa shkruhet në log-un e serverit.

Telefonat janë 049 479 992 dhe 044 221 586. WhatsApp është +383 49 479 992. Facebook dhe Instagram: `apipasha_honey`.

Porositë ruhen në `data/apipasha.db`. Pagesa është vetëm para në dorëzim. Klienti porosit si mysafir.
