# Build brief: Diamond Coat Detailing

Paste this entire document into Claude Code as your first message in a fresh session, in this project's folder. Don't summarise it: execute it.

**Before writing any code, do these in order:**
1. Read `brief/client-info.md` and `brief/demo-services-copy.md`.
2. Open `site/images/logo.png` and look at it.
3. List everything in `photos/`. What is in there decides whether a Work page gets built (see section 3).

## 1. Role and project overview

You are the designer and developer building a real website for a real one-person business, to the standard of a paid studio job. This is not a template exercise. There is an older demo at https://diamond-coat-detailing.pages.dev. Use it for facts and copy reference only. Do not copy its layout.

> **Working directory rule (non-negotiable):** Work entirely inside the
> root folder this Claude Code session is already running in. Do not
> create a new project folder inside Downloads, OneDrive, Desktop, or
> anywhere else: this session's current folder IS the project root. All
> files, images, and assets for Diamond Coat Detailing live inside it, and
> nothing gets written outside it unless you're explicitly told otherwise
> mid-session.

**The angle to lean on hard:** it is one bloke, Jack. He does every car himself, by hand. You drop it at his place in Victoria Point or he comes to your driveway anywhere in the Redlands. You text him a photo, he tells you what it needs and what it costs, and he says straight up when a job is beyond what he does. Every page should feel like dealing with Jack, not booking a franchise.

### Git rules (non-negotiable)
- Repo: `realprabhvirk/diamondcoatdetailing`.
- Commit and **push everything to `main`, every time**. No feature branches, no pull requests.
- **No preview URLs and no preview deployments.** Production only.
- If hosting on Cloudflare Pages: no build command, output directory `site`. If the existing `diamond-coat-detailing` project is a direct upload rather than Git connected, deploy with `npx wrangler pages deploy site --project-name diamond-coat-detailing --branch main`.
- This repo is public. Never commit Jack's street address, personal details, unblurred number plates or any key.

### Punctuation rule (non-negotiable)
**No em dashes (U+2014) anywhere on the website.** Not in copy, titles, meta descriptions, alt text, comments or CSS. Normal hyphens are fine. Do not use the `&mdash;` entity either. The old demo breaks this in its footer, so do not paste from it blindly.

## 2. Client snapshot

| Fact | Detail |
|---|---|
| Business name | Diamond Coat Detailing |
| Owner and operator | Jack |
| Phone | 0480 253 451, link as `+61480253451` |
| Email | diamondcoatdetails@gmail.com (verify before publishing) |
| Base | Victoria Point QLD 4165 |
| Model | Drop-off at Jack's place, or mobile across the Redlands |
| Google | 5.0 from 6 reviews |
| Facebook | https://www.facebook.com/p/Diamond-Coat-Detailing-61585156201985/ |
| Instagram | https://www.instagram.com/diamond_coatdetailing |
| Hours | Not published. The Google listing says 24 hours, which is unconfirmed. |
| Pricing | Quoted per car from a photo. No price list. |

**Services:**
1. Interior detail: vacuum seats, carpets, mats and boot, wipe dash, console, wheel and door trims.
2. Stain removal and shampoo for seats and carpets.
3. Exterior hand wash and hand wax, wheels included.
4. Clay bar treatment: lifts bonded fallout, tar and grime so wax and polish sit properly.
5. Machine cut, polish and buff: gloss back, light scratches and swirl marks out.
6. Full detail, inside and out.

**Not offered:** ceramic coating, paint protection film, full paint correction. Deep scratches through the paint go to a panel shop.

The business name has "Coat" in it. Do not let that turn into any claim or visual suggesting ceramic coating.

## 3. Assets: logo and photos

### Logo
- `site/images/logo.png` is the real logo. Use it exactly as it is. No redrawing, recolouring, retracing or new wordmark.
- It has a navy background baked in (`#0C1828` at the corners). Put it on that exact navy so no box shows around it.
- You may make resized copies (header, favicon, social share card) by cropping and scaling only. The full logo is unreadable at header size, so crop the diamond and car for the header mark and set the name beside it in live text.

### Photos
The old demo uses stock and Wikimedia photos, and its "Recent jobs" gallery presents them as Jack's work. **Do not repeat that.** It is misleading to customers and it makes Jack look like a liar if one of them recognises a stock shot.

**If `photos/` has real images:**
- Look at every file and identify what is actually in it.
- Save renamed copies to `site/images/` as lowercase kebab-case, for example `ute-cabin-after-vacuum.jpg`. No camera filenames.
- Blur number plates. Crop out faces, house numbers and street signs.
- Generate `.webp` versions, keep a JPG fallback, write specific alt text.
- Pair true before and after shots only when they are clearly the same car.
- Build `work.html` only if there are at least 6 usable photos.

**If `photos/` is empty:**
- Do not build `work.html` and do not link to it.
- Build the hero and service sections so they look finished with type, colour and the facet geometry alone.
- At most 3 properly licensed stock photos for service illustration, with no visible brands or plates. Never caption them as recent work, results, before or after. Credit them in the footer and list each one in `brief/image-sources.md`.

Do not scrape Facebook or Instagram. Jack sends his originals.

## 4. File structure

```
site/
  index.html
  services.html
  work.html        (only if section 3 allows it)
  styles.css
  main.js
  images/
brief/             (docs, never deployed)
photos/            (originals, never deployed)
```

Vanilla HTML, CSS and JavaScript. No framework, no build step, no npm dependency in the site, no bundler. No inline styles or inline scripts. `site/index.html` must work when opened directly, so use relative paths.

## 5. Design direction

### Banned
- Warm cream background with a terracotta accent and a big serif headline.
- Near-black background with one neon accent sprayed everywhere.
- Hairline-rule newspaper layout.
- Centred hero over a gradient blob with a stock photo of smiling people.
- Numbered "01 / 02 / 03" feature cards, unless it is a real sequence.
- Emoji, generic icon-pack icons standing in for photography.
- "World-class", "premier", "showroom finish", "passionate about excellence".
- Three identical rounded cards in a row, glassmorphism, sparkle icons, water droplet clip art.

### Colour (sampled from the logo)
```css
:root {
  --navy: #0C1828;      /* logo background: header, hero, footer */
  --navy-lift: #14263D; /* panels sitting on navy */
  --facet: #40BFF6;     /* lit face of the diamond: actions on navy */
  --facet-deep: #1B98DB;/* shaded face: shapes and dividers, not small text */
  --ink-blue: #0A628F;  /* links and small accents on light sections */
  --paint: #F4F8FB;     /* light reading sections, white with a cool tint */
}
```
Alternate navy and light sections so it does not read as a dark theme with a neon accent. Dark text on light sections is `--navy`. Buttons filled with `--facet` take navy text, not white.

### Type
- Display: **League Spartan**, 700 and 800. It matches the heavy geometric lettering arched around the logo.
- Body: **Figtree**, 400 and 600. Open and easy to read on a phone in a driveway.
- Load only those weights, with `font-display: swap` and a system fallback.

### Signature element
The **facet cut**. Take the angles of the diamond in the logo and use them as the hero's large shape and as the edge between the hero and the first light section. On first load, one band of light sweeps once across the facets, like a lamp passing over freshly polished paint. It runs once, never loops.

Everything else stays disciplined: flat colour, straight edges, plenty of space, left-aligned text.

### Motion
The one hero sweep, subtle hover states, and nothing more than a light scroll reveal. With `prefers-reduced-motion: reduce`, there is no motion at all. Content must be visible without JavaScript.

### Quality floor
Fully responsive, visible keyboard focus on every interactive element, real alt text, semantic HTML5 (`header`, `nav`, `main`, `section`, `footer`), one `h1` per page, correct heading order.

## 6. Location

Mobile and drop-off business run from home. **No map, no pin, no street address.** Say it in words:

> Based in Victoria Point. Drop it off, or Jack comes to you anywhere in the Redlands. You get the drop-off address when you book.

Do not invent a list of serviced suburbs.

## 7. Page by page

Most visitors are on a phone, from Google or Facebook. The job of every page is to get them to text Jack.

### Global
- Header: cropped logo mark, business name, Services, Work (if built), and a "Text Jack" button.
- Mobile: a slim bottom bar with "Text Jack" and "Call". It must not cover content or focus outlines.
- Primary link: `sms:+61480253451`. Secondary: `tel:+61480253451`. On desktop show the number as readable text too, since `sms:` often does nothing there.
- Footer: full logo, "Victoria Point and the Redlands", phone, email, Facebook, Instagram, copyright.

### index.html
1. **Hero (navy, facet cut).** `h1` direction: "Car detailing by hand, in Victoria Point or your driveway." Tighten it if you can, but keep Jack's way of working and the suburb. One line under it naming Jack. Buttons: "Text Jack a photo" and "Call 0480 253 451".
2. **How booking works (light).** This one is a real sequence, so numbering is allowed: text a photo with make and model, Jack says what it needs and the price, drop it off or he comes to you.
3. **What he does.** The six services as a scannable list with one plain line each, linking to `services.html#anchor`. Not six identical cards. Give the full detail more room than the rest.
4. **Drop-off or mobile.** Two clearly separate columns, stacked on mobile.
5. **Reviews.** "5.0 on Google from 6 reviews" with a link to the listing. The old demo quotes: "Jack was a professional, organised and thorough car detailer." Use it only after checking it word for word on Google. Never write, edit or pad a review.
6. **What he doesn't do.** Short and confident: no ceramic coating, no film, no full paint correction. This builds trust, so do not bury it.
7. **Closing call.** "Not sure what it needs? Text Jack a photo."

### services.html
- Intro: every job is done by Jack, by hand.
- One section per service with an `id`, in this order: interior, stains and shampoo, exterior wash and hand wax, clay bar, cut polish and buff, full detail.
- Each section covers what gets done, the problem it fixes, and a "Suits" line (family car, pre-sale, after a beach trip, car parked outside near the bay, swirl marks from automatic washes).
- Vary the layout between sections. Heavier jobs get more space.
- Pricing block: depends on car size and condition, text a photo. No "from $X".
- Mobile visit notes: needs room to work around the car. Ask Jack about tap and power when booking.

### work.html (only with real photos)
- Headline in plain words, for example "Cars Jack has done."
- Grid of real jobs, before and after pairs first, keyboard accessible lightbox.
- Short factual captions: car type and what was done. No suburbs or owner names.

## 8. Copy and tone

Write like Jack talking to a neighbour: plain, short, Australian spelling, specific.

- Bad: "We deliver premium detailing solutions that exceed expectations."
- Good: "Sand in the boot, juice on the back seat, mud on the mats. Jack gets it out."

Refer to him as "Jack", not "our team". There is no team.

## 9. main.js

- Mobile nav toggle with `aria-expanded`, keyboard operable, closes on Escape and outside click.
- Smooth on-page anchor scrolling, off when reduced motion is set.
- Scroll reveal that does nothing under reduced motion.
- Lightbox only if `work.html` exists: focus trapped, Escape closes, arrow keys move, focus returns to the thumbnail.
- **No contact form and no backend.** Contact is text, call, email and socials.

## 10. Technical, SEO and accessibility

- Unique `<title>` and meta description per page, mentioning car detailing and Victoria Point naturally.
- Open Graph tags and a share image made from the real logo.
- Favicon from the cropped diamond.
- `LocalBusiness` JSON-LD: name, phone, email, Victoria Point QLD 4165, area served Redlands, `sameAs` socials. No street address, no hours, no rating markup.
- `<meta name="robots" content="noindex">` on every page until Jack approves the site. Remove it at launch.
- `<picture>` with WebP and JPG fallback, `width` and `height` set, `loading="lazy"` below the fold.
- WCAG AA contrast checked on the real colour pairs.
- No console errors, broken links or unused CSS.

## 11. Definition of done

- [ ] Real logo, unaltered, with no visible box around it.
- [ ] No stock photo presented as Jack's work anywhere.
- [ ] Phone, text, email, Facebook and Instagram links all tested.
- [ ] No street address, map, hours or prices on the site.
- [ ] Ceramic coating only ever mentioned as something Jack does not do.
- [ ] `grep -rnP "\x{2014}|&mdash;|&#8212;" site/` returns nothing.
- [ ] Checked at 360px, 768px and 1440px wide, with screenshots you actually looked at.
- [ ] Reduced motion tested.
- [ ] No lorem ipsum or placeholder text.
- [ ] Everything committed and pushed to `main`. No other branches.
- [ ] Gut check: if swapping the name and logo would make this work for any other detailer, revise it.

## 12. Open items to confirm with Jack before launch

1. Email address is correct.
2. Real hours. "Open 24 hours" on Google is probably wrong and worth fixing there too.
3. Mobile service really covers all of the Redlands, and any travel fee.
4. Whether he needs the customer's tap and power on mobile jobs.
5. The service list, especially stain shampoo and what he does not offer.
6. Review quote wording, and that he is happy to have it shown.
7. Real photos of his work, with permission from the car owners where needed.
8. Whether he wants the street address shown at all.
9. Domain name, registered under his ABN.
