# APIPASHA

Dyqan bletarie për APIPASHA SH.P.K. në Klinë, Kosovë.

## Nisja

```bash
npm install
cp .env.example .env
npm run dev
```

Hapni http://127.0.0.1:5173

Për të provuar Worker-in si në Cloudflare, pa dërguar email të vërtetë:

```bash
npm run build
npx wrangler dev
```

## Konfigurimi

Vendosni vlerat reale në mjedis. Mos i ruani në git.

- `GMAIL_APP_PASSWORD` — fjalëkalimi i aplikacionit të Gmail. Lexohet vetëm nga sekreti i mjedisit. Mos e ruani në git, mos e shkruani në kod dhe mos e printoni në log.
- `GMAIL_USER` — llogaria që dërgon email-in. Nëse mungon, përdoret `agon.mustafaj.shmlg@gmail.com`.
- `OWNER_EMAIL` — email-i i pronarit për porositë e reja. Nëse mungon, përdoret `api.pasha03@gmail.com`.
- `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` — mbeten për serverin lokal Node. Faqja live nuk i përdor.
- `WHATSAPP_NUMBER` — opsional. Nëse mungon, biseda dhe mesazhi i porosisë përdorin +383 49 479 992.
- `SITE_URL` — domain-i publik.

Pas porosisë, faqja hap WhatsApp te +383 49 479 992 me tekstin e porosisë dhe URL-në e fotos së çdo produkti. Nuk duhet llogari WhatsApp Business dhe nuk duhet `WHATSAPP_TOKEN`. Lidhja e WhatsApp nuk mund ta bashkëngjisë foton. Mesazhi përmban vetëm URL-në e fotos. Fotot mbeten në konfirmim.

Email-i i porosisë dërgohet veçmas, te `api.pasha03@gmail.com`, nga llogaria Gmail. Versioni HTML i vendos produktet në një tabelë me kolonat Produkti, Sasia, Shuma dhe Foto. Versioni tekst mbetet si rezervë. Email-i përmban numrin e porosisë, produktet, sasitë, totalin, emrin, telefonin, adresën, vendndodhjen, pagesën në dorëzim dhe lidhjet e fotove. Nëse email-i dështon, klienti e sheh rezultatin dhe mund ta përfundojë porosinë në WhatsApp.

Telefonat publikë mbeten 049 479 992 dhe 044 221 586. Butonat e kontaktit tregojnë WhatsApp dhe Email. WhatsApp për bisedë dhe porosi është +383 49 479 992. Email-i i dyqanit për këta butona është `api.pasha03@gmail.com`. Facebook: `https://www.facebook.com/APiPASHAhoney`. Instagram: `https://www.instagram.com/apipasha_honey/`.

Kur serveri Node është i ndezur, porositë ruhen në `data/apipasha.db`. Faqja statike e shfaq katalogun nga produktet e futura në frontend dhe nuk pret `/api/products`. Pagesa është vetëm para në dorëzim. Klienti porosit si mysafir. Pas porosisë hapet WhatsApp me tekstin e porosisë.

## Cloudflare

Pronari e bën deploy vetë. Ky konfigurim nuk publikon asgjë.

`wrangler.jsonc` i thotë `npx wrangler deploy` të ndërtojë dyqanin, të ngarkojë skedarët statikë nga `dist` dhe të shtojë Worker-in që dërgon email-in e porosisë. Faqja mbetet statike. Vetëm `/api/order-email` e thërret Worker-in.

Në Cloudflare, te Workers Builds:

- Dega e prodhimit: `main`.
- Emri i Worker-it duhet të jetë `api-pasha`, i njëjtë me `name` në `wrangler.jsonc`.
- Root directory: rrënja e repos.
- Build command: `npm run build`
- Deploy command: `npx wrangler deploy`
- Preview command: `npx wrangler preview`. `wrangler.jsonc` ka bllokun `previews`, që ky komandë e kërkon.

Pas merge, pronari duhet të shtojë këto sekrete në Cloudflare, te Worker `api-pasha`:

- `GMAIL_APP_PASSWORD`
- `GMAIL_USER`

Mos i vendosni këto vlera në git. Nëse `GMAIL_APP_PASSWORD` mungon, `POST /api/order-email` kthen gabim të qartë dhe porosia vazhdon me WhatsApp.

Një deploy e shfaq katalogun, shportën dhe porosinë. WhatsApp hapet te +383 49 479 992 me tekstin e porosisë dhe URL-në e fotos së çdo produkti, duke përdorur adresën live `https://api-pasha.agonmustafaj01.workers.dev`. Serveri Node dhe baza `data/apipasha.db` mbeten për punën lokale.
