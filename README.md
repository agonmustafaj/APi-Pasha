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

- `OWNER_EMAIL` — email-i i pronarit për porositë e reja. Për testim përdoret `agon.mustafaj.shmlg@gmail.com`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — nevojiten që email-i i porosisë të dërgohet. Mos e ruani fjalëkalimin e SMTP në git. Email-i përmban të dhënat e porosisë dhe fotot e produkteve.
- `WHATSAPP_NUMBER` — opsional. Nëse mungon, biseda dhe mesazhi i porosisë përdorin +383 49 622 017.
- `SITE_URL` — domain-i publik.

Pas porosisë, faqja hap WhatsApp te +383 49 622 017 me tekstin e porosisë. Nuk duhet llogari WhatsApp Business dhe nuk duhet `WHATSAPP_TOKEN`. Lidhja e WhatsApp nuk mund të bashkëngjisë foto. Fotot mbeten në konfirmim dhe në email.

Nëse SMTP nuk është konfiguruar, email-i nuk dërgohet. Porosia ruhet dhe mungesa shkruhet në log-un e serverit.

Telefonat publikë mbeten 049 479 992 dhe 044 221 586. WhatsApp për bisedë dhe porosi është +383 49 622 017. Facebook dhe Instagram: `apipasha_honey`.

Porositë ruhen në `data/apipasha.db`. Pagesa është vetëm para në dorëzim. Klienti porosit si mysafir.
