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

- `OWNER_EMAIL` — email-i i pronarit për porositë e reja. Nëse mungon, përdoret `api.pasha03@gmail.com`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — nevojiten që email-i i porosisë të dërgohet. Mos e ruani fjalëkalimin e SMTP në git. Email-i përmban të dhënat e porosisë dhe fotot e produkteve.
- `WHATSAPP_NUMBER` — opsional. Nëse mungon, biseda dhe mesazhi i porosisë përdorin +383 49 479 992.
- `SITE_URL` — domain-i publik.

Pas porosisë, faqja hap WhatsApp te +383 49 479 992 me tekstin e porosisë dhe URL-në e fotos së çdo produkti. Nuk duhet llogari WhatsApp Business dhe nuk duhet `WHATSAPP_TOKEN`. Lidhja e WhatsApp nuk mund të bashkëngjisë foton. Mesazhi përmban vetëm URL-në e fotos. Fotot mbeten në konfirmim. Email-i i porosisë është i ndalur për tani.

Nëse SMTP nuk është konfiguruar, email-i nuk dërgohet. Porosia ruhet dhe mungesa shkruhet në log-un e serverit.

Telefonat publikë mbeten 049 479 992 dhe 044 221 586. WhatsApp për bisedë dhe porosi është +383 49 479 992. Facebook dhe Instagram: `apipasha_honey`.

Kur serveri Node është i ndezur, porositë ruhen në `data/apipasha.db`. Faqja statike e shfaq katalogun nga produktet e futura në frontend dhe nuk pret `/api/products`. Pagesa është vetëm para në dorëzim. Klienti porosit si mysafir. Pas porosisë hapet WhatsApp me tekstin e porosisë.

## Cloudflare

Pronari e bën deploy vetë. Ky konfigurim nuk publikon asgjë.

`wrangler.jsonc` i thotë `npx wrangler deploy` të ndërtojë dyqanin dhe të ngarkojë skedarët statikë nga `dist`.

Në Cloudflare, te Workers Builds:

- Dega e prodhimit: `main`.
- Emri i Worker-it duhet të jetë `api-pasha`, i njëjtë me `name` në `wrangler.jsonc`.
- Root directory: rrënja e repos.
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Preview command: `npx wrangler preview`. `wrangler.jsonc` ka bllokun `previews`, që ky komandë e kërkon.

Një deploy statik e shfaq katalogun, shportën dhe porosinë pa serverin Node. Pas porosisë hapet WhatsApp te +383 49 479 992 me tekstin e porosisë dhe URL-në e fotos së çdo produkti, duke përdorur adresën live `https://api-pasha.agonmustafaj01.workers.dev`. Serveri Node dhe baza `data/apipasha.db` mbeten për punën lokale. Email-i i pronarit është `api.pasha03@gmail.com`, por email-i është i ndalur dhe faqja statike nuk e dërgon pa backend dhe sekret SMTP.
