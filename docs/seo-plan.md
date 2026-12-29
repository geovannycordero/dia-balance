# SEO plan

Researched 2026-12-29 against the repo, the live site and current Google documentation.

**Scope decided:** self-registration with manual admin approval, English only, a few static pages, no blog.

**Status:** phases 0, 2 and 3 are implemented. Still open: the domain (phase 1), legal review, the two search-intent pages (phase 4) and launch (phase 5). Confirmed: free, US audience, approval within 24 hours. The findings below describe the site before this work.

## Summary

The site can't rank today because it has no public content. `/` returns a 307 to `/auth/signin`, so a sign-in form is the only page Google can index. The order of work is:

1. Fix what would mislead or lose visitors (phase 0).
2. Move to a custom domain (phase 1).
3. Publish a landing page and the technical basics (phase 2).
4. Open registration with approval (phase 3).
5. Add two search-intent pages (phase 4).
6. Launch and measure (phase 5).

Phases 2 and 3 can be built in either order, but should be **released together**. A landing page whose button leads to "only pre-approved email addresses can sign in" wastes the visit.

## Current state

| Finding                                                    | Evidence                                                                                                                      | Impact                                                    |
| ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------- |
| No indexable content                                       | `middleware.ts` and `src/app/page.tsx` both redirect `/`                                                                      | Blocks everything else                                    |
| No `robots.txt` or `sitemap.xml`                           | Both return 404 live                                                                                                          | Low on a small site, but trivial to fix                   |
| Same title and description on every page                   | Only `src/app/layout.tsx` exports metadata                                                                                    | Medium                                                    |
| No canonical, Open Graph or structured data                | Absent from the live HTML                                                                                                     | Medium: poor link previews, unclear site name             |
| Sign-in page is indexable                                  | No `noindex` on `/auth/*`                                                                                                     | It would compete with the landing page for the brand name |
| Hosted on `*.up.railway.app`                               | Live URL                                                                                                                      | High: you don't own the address any reputation accrues to |
| No privacy policy, terms or about page                     | No such routes                                                                                                                | High for a health product                                 |
| Some analytics insights are not calculated                 | `buildInsights` in `src/app/api/analytics/route.ts`                                                                           | High: see phase 0                                         |
| Access-denied message never appears                        | `src/app/auth/error/page.tsx` reads `searchParams` synchronously, but it is a Promise in this Next.js version. Confirmed live | Breaks the message unapproved users need                  |
| Geist and Geist Mono preloaded, but `body` is set to Arial | `src/app/globals.css`, `src/app/layout.tsx`                                                                                   | Two font downloads with little or no visible use          |
| 466 KB app icon                                            | `public/android-chrome-512x512.png`                                                                                           | Low                                                       |

Already fine: HTTPS, server-rendered HTML, `lang="en"`, mobile viewport, real 404 status codes, and about 0.25 s to first byte. The sign-in page loads about 200 KB of compressed JS and CSS.

## What current guidance says

**Worth doing**

- **Original, people-first content.** Google says unique, "non-commodity" content will likely matter more in the long run than anything else in its AI search guide. [1]
- **Ordinary SEO also covers AI Overviews and AI Mode.** A page must be indexed and eligible for a snippet. Sites are included in these features by default, with an opt-out in Search Console. [1][2]
- **Trust.** Health is a "Your Money or Your Life" topic, where Google gives more weight to experience, expertise, authority and trust. Say who made the site. Invented authors or credentials are treated as deception. [3]
- **`WebSite` structured data on the home page.** It is the strongest signal for the site name shown in results. [4]
- **Core Web Vitals.** Good means LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1 at the 75th percentile. They help, but relevance comes first. [5][6]

**Skip these**

| Tactic                                                   | Why                                                                                  |
| -------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| `llms.txt`, AI-specific markup, content "chunking"       | Google Search ignores or doesn't need them [1]                                       |
| `FAQPage` structured data                                | FAQ rich results stopped on 7 May 2026 [7]. A visible FAQ is still useful to readers |
| App star ratings in search                               | Requires a genuine rating or review [8]. Never invent one                            |
| A page for every keyword variation                       | Can violate the scaled content abuse policy [1]                                      |
| `keywords` meta tag, sitemap `priority` and `changefreq` | Google ignores them                                                                  |
| General diabetes articles                                | Needs medical expertise, and the field is dominated by established health publishers |

## Positioning

Searches for diabetes trackers mostly returned **iOS App Store listings**, and few browser-based tools. That suggests an angle: _a diabetes log that works in any browser, with nothing to install, and produces a PDF for your doctor._

Two limits on the copy:

- **Glucose is mg/dL only.** The UK, Canada and Australia mainly use mmol/L. Target US searches and state the unit on the page, or add mmol/L support first.
- **Describe recording and reporting, not medical outcomes.** Avoid "improve", "control", "predict" and dosing claims. The README's "Predictive Insights" wording should not be reused.

Candidate searches are below. They are **hypotheses, not measured volumes**. Check them in Google Keyword Planner before writing.

| Page                          | Intent              | Candidate searches                                                   |
| ----------------------------- | ------------------- | -------------------------------------------------------------------- |
| `/`                           | Find a tool         | online diabetes log, diabetes tracker website, diabetes diary no app |
| `/blood-sugar-log`            | Record readings     | blood sugar log, printable blood sugar log, blood glucose log sheet  |
| `/diabetes-report-for-doctor` | Prepare for a visit | blood sugar report for doctor, glucose log PDF                       |

## Phase 0: Fix before inviting traffic

1. **Remove or compute the hard-coded insights.** When both data types exist, the app shows claims such as "Glucose readings tend to be lower within a few hours after exercise" and "Days with better sleep quality appear to align with more stable glucose readings" without calculating either. Users may take them as findings from their own data. _Recommended: delete the exercise, insulin and sleep statements_, and keep the average glucose and weight change, which are calculated.
2. **Fix the auth error page.** Make it `async`, type `searchParams` as a Promise and `await` it. Change the message to cover "awaiting approval".
3. **Remove the unused fonts.** Delete both Geist imports and their CSS variables, or remove the Arial override if you want Geist. Check the result visually.
4. **Clean up assets.** Compress the PNG icons and delete the unused `file.svg`, `globe.svg`, `next.svg` and `window.svg`.

## Phase 1: Custom domain

Do this before promoting any URL, so you don't have to migrate rankings later.

1. Buy a domain. Search the name first, for existing health products and trademarks.
2. Add it in Railway, with **both** the CNAME and TXT records. Requests return 404 until the TXT record is verified. [9]
3. Pick one host (`example.com` or `www`) and redirect the other.
4. Update `NEXTAUTH_URL`, `EMAIL_FROM` and the verified sending domain in Resend.
5. Add the new origin to the R2 bucket's CORS rules. The browser uploads food photos directly to R2, so uploads would otherwise fail.
6. **Before redirecting, ask current users to open the app online and let it sync.** Offline entries live in `localStorage`, which is tied to the domain. Unsynced health records would be stranded on the old address. Users will also need to sign in again and reinstall the home-screen app.
7. Redirect the old host permanently, and keep it for at least a year. [10]

```ts
// next.config.ts
async redirects() {
  return [
    {
      source: '/:path*',
      has: [{ type: 'host', value: 'dia-balance-production.up.railway.app' }],
      destination: 'https://YOUR-DOMAIN/:path*',
      permanent: true,
    },
  ];
},
```

## Phase 2: Landing page and technical basics

### Routing

- `middleware.ts`: on `/`, redirect to `/dashboard` only when there is a valid token. Otherwise continue.
- `src/app/page.tsx`: replace the redirect with the landing page, and remove `getServerSession` so it is statically rendered.
- Optional: rename `middleware.ts` to `proxy.ts`, since the `middleware` convention is deprecated. This has no SEO effect.

### Files

| File                                                         | Change                                                              |
| ------------------------------------------------------------ | ------------------------------------------------------------------- |
| `src/lib/site.ts`                                            | New: `export const SITE_URL = 'https://YOUR-DOMAIN'`                |
| `src/app/layout.tsx`                                         | `metadataBase`, title template, default Open Graph and Twitter card |
| `src/app/page.tsx`                                           | Landing page, its metadata and JSON-LD                              |
| `src/app/robots.ts`                                          | New                                                                 |
| `src/app/sitemap.ts`                                         | New: public pages only                                              |
| `src/app/opengraph-image.png`                                | New: static 1200×630 image, plus `opengraph-image.alt.txt`          |
| `src/app/auth/layout.tsx`                                    | New: `robots: { index: false }` for all auth pages                  |
| `src/app/not-found.tsx`                                      | New: branded 404 linking home                                       |
| `src/app/{about,privacy,health-data-privacy,terms}/page.tsx` | New: static pages                                                   |

```ts
// src/app/layout.tsx
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: 'Dia Balance: Online Diabetes Log', template: '%s | Dia Balance' },
  openGraph: { siteName: 'Dia Balance', type: 'website', locale: 'en_US' },
  twitter: { card: 'summary_large_image' },
  // existing description, manifest and icons stay
};

// src/app/robots.ts
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: '*', allow: '/', disallow: '/api/' },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
```

Three traps:

- **Don't set `canonical` in the root layout.** Every page would inherit it and point at the home page. Set `alternates: { canonical: '/path' }` on each public page.
- **Don't block `/auth/` in `robots.txt`.** Google must be able to crawl a page to see its `noindex`. [11]
- **A page that sets its own `openGraph` replaces the layout's whole object**, including `siteName`. Repeat the shared fields there.

### Structured data (home page only)

`WebSite` with `name` and `url`, plus `WebApplication` with `applicationCategory: 'HealthApplication'`, `operatingSystem: 'Any'`, and `offers.price: 0` if it is free. The app entry won't earn a rich result without genuine reviews; it only describes the product. Render it in a plain `<script type="application/ld+json">` and escape `<` as `\u003c`.

### Landing page content

1. One `h1`, for example "A diabetes log that works in your browser".
2. A **Request access** button, with one line explaining manual approval and how long it takes.
3. Real screenshots using demo data, through `next/image` with alt text. Don't lazy-load the main one.
4. What you can record, how the charts look, and what the PDF report contains.
5. A short visible FAQ: cost, approval, units, offline use, who can see the data, exporting and deleting.
6. "Not medical advice" notice, and links to about, privacy, health data privacy and terms.

### About and legal pages

- **About:** who builds it and why, a contact address, and an honest statement of whether any clinician is involved.
- **Privacy:** match what the app does. Cover the health data collected, Railway, Resend and Cloudflare R2, retention, and deletion.
- **Health data privacy:** Washington's My Health My Data Act requires covered businesses, including small ones, to put a separate link to a consumer health data policy on the home page. It also grants deletion rights. [12]
- **Breach notice:** the FTC withdrew its 2021 health app statement in September 2026, but reporting says the 2024 Health Breach Notification Rule remains in force. [13]

Get a legal review of these pages before opening registration to the public. This plan is not legal advice.

## Phase 3: Registration with approval

1. **`/request-access` page and API route.** Collect email and an optional name, validated with Zod. Don't ask for health details.
2. **Create the user with `isActive: false` explicitly.** The schema default is `true`, so omitting it would approve everyone automatically. Also change the default to `false` in a migration (the seed scripts already set it explicitly).
3. **Return the same response whether or not the email exists.** Otherwise the form reveals who uses a diabetes app. The sign-in form has the same problem, because it shows an error only for unapproved addresses. Give it the same neutral response.
4. **Admin approval.** Add an `/admin` page listing pending users with an Approve button, restricted on the server to an `ADMIN_EMAILS` environment variable. Notify admins of new requests. Send the applicant an approval email with a sign-in link; without it, approved people won't know to return.
5. **Abuse limits.** Rate-limit access requests, code requests and code attempts. This is required before opening registration.
6. **Account deletion.** None exists today. It must remove the user, their actions and their food photos in R2.

Test that a new user is inactive, a duplicate gets an identical response, a non-admin can't approve, and limits apply.

## Phase 4: Two search-intent pages

Publish these only if each is useful without signing up.

- **`/blood-sugar-log`**: a free printable log (print stylesheet or PDF) with the fields the app uses, a filled-in example, and how the online version differs.
- **`/diabetes-report-for-doctor`**: a real sample PDF made from demo data, with an explanation of each section.

Link both from the landing page with descriptive text, and from each other. Cite primary sources such as the ADA, CDC or NIDDK for any medical statement, and show the author and last-reviewed date.

## Phase 5: Launch and measurement

**Launch**

1. Verify the domain property in Google Search Console, then submit the sitemap.
2. Request indexing for the home page and check the rendered HTML with URL Inspection.
3. Import the site into Bing Webmaster Tools.
4. Validate the structured data and test link previews.

**Get the first links.** A new domain has no reputation. Add the URL to the GitHub repo, which is already public, then share it honestly in developer and diabetes communities that allow it. Don't buy links or seed fake mentions.

**Measure**

| Metric                                            | Source                                                       | When                      |
| ------------------------------------------------- | ------------------------------------------------------------ | ------------------------- |
| Public pages indexed                              | Search Console                                               | Weekly in the first month |
| Impressions and queries, excluding the brand name | Search Console                                               | Monthly                   |
| Core Web Vitals                                   | PageSpeed Insights at first; field data needs enough traffic | At launch, then quarterly |
| Access requests, approvals and first sign-ins     | Database                                                     | Monthly                   |

**Don't add Google Analytics or advertising pixels.** On a health site they can disclose sensitive information. Search Console and database counts answer the questions above.

**Expectations.** Brand searches should come first; competitive terms such as "diabetes tracker" may never be realistic. Review after three months: improve pages with impressions but few clicks, and reconsider pages with no impressions. Google's dashboard lists a core update that started on 16 December 2026 as still running [14], so don't read much into early movement.

## Automated check

One Playwright file, `e2e/seo.spec.ts`, run **signed out** (`storageState: { cookies: [], origins: [] }`, since the suite is signed in by default):

- `/` returns 200 without redirecting and has one `h1`.
- Every sitemap URL returns 200, has a unique title and description, a self-referencing canonical, and no `noindex`.
- `/auth/signin` has `noindex`.
- `robots.txt` links to the sitemap and doesn't block `/auth/`.
- `/dashboard` still redirects to sign-in.

## Suggested pull requests

1. Phase 0 fixes.
2. Domain configuration and redirect, after users have synced.
3. Landing page, metadata, legal pages and the SEO test.
4. Registration, approval, rate limits and account deletion.
5. The two search-intent pages.

Release 3 and 4 together.

## Decisions needed

1. Which domain?

## Sources

1. [Google: Optimizing for generative AI features](https://developers.google.com/search/docs/fundamentals/ai-optimization-guide)
2. [Google: Search generative AI control](https://support.google.com/webmasters/answer/16908024) (read through search results)
3. [Google: Creating helpful, people-first content](https://developers.google.com/search/docs/fundamentals/creating-helpful-content)
4. [Google: Site names](https://developers.google.com/search/docs/appearance/site-names)
5. [web.dev: Core Web Vitals thresholds](https://web.dev/articles/defining-core-web-vitals-thresholds) (read through search results)
6. [Google: Page experience](https://developers.google.com/search/docs/appearance/page-experience)
7. [Google: Documentation changelog](https://developers.google.com/search/updates)
8. [Google: Software app structured data](https://developers.google.com/search/docs/appearance/structured-data/software-app)
9. [Railway: Working with domains](https://docs.railway.com/networking/domains/working-with-domains)
10. [Google: Site moves](https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes)
11. [Google: Block indexing with noindex](https://developers.google.com/search/docs/crawling-indexing/block-indexing)
12. [Washington Attorney General: My Health My Data Act](https://www.atg.wa.gov/protecting-washingtonians-personal-health-data-and-privacy)
13. [FTC press release](https://www.ftc.gov/news-events/news/press-releases/2026/09/ftc-withdraws-obsolete-policy-statement) (page blocked automated access; based on search summaries)
14. [Google Search Status Dashboard: Ranking](https://status.search.google.com/products/rGHU1u87FJnkP6W2GwMi/history)

Next.js details come from the docs bundled with the installed version, 16.5.3.
