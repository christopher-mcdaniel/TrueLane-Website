<div align="center">

<img src="assets/icon.png" width="96" alt="TrueLane" />

# TrueLane Website

**A fast, hand-built marketing site: three audiences, one design system, no framework.**
The live site for TrueLane, built and written by one person, and a working example of the sites I build for other businesses.

[Live site](https://usetruelane.com) · [Pages](#the-pages) · [How it is built](#how-it-is-built) · [Websites as a service](#want-a-site-like-this)

[![Home page](assets/home-desktop.jpg)](https://usetruelane.com)

</div>

---

## What this is

The site that sells [TrueLane](https://usetruelane.com): a driver app for owner-operators, a dispatch desk for fleets, and a data service for carriers who keep the TMS they have. It has to speak to three different buyers without confusing any of them, load fast on a phone at a truck stop, and turn a visit into a booked call. This repository holds the source of its pages, styles and scripts.

## The pages

**Home**, shown above, opens with the promise and a verdict card you can drag to price a different offer. From there each kind of buyer has a page of their own.

| | |
| --- | --- |
| [![Driver App](assets/app-desktop.jpg)](https://usetruelane.com/app)<br>**Driver App.** For owner-operators: a quick margin check, screen recordings and the beta invite. | [![TrueLane Desk](assets/desk-desktop.jpg)](https://usetruelane.com/desk)<br>**TrueLane Desk.** For fleets: what is inside, a short tour and a price that follows the truck count. |
| [![Carrier Consulting](assets/carriers-desktop.jpg)](https://usetruelane.com/consulting)<br>**Carrier Consulting.** For carriers keeping their TMS: the Leak Read, with sample findings. | [![Enterprise](assets/enterprise-desktop.jpg)](https://usetruelane.com/enterprise)<br>**Enterprise.** For 50 trucks and up, with many companies under one parent. |
| [![Integrations](assets/integrations-desktop.jpg)](https://usetruelane.com/integrations)<br>**Integrations.** A long list made short: search it, or filter it by what each system does. | [![Pricing](assets/pricing-desktop.jpg)](https://usetruelane.com/pricing)<br>**Pricing.** Every plan on one page, sorted by who is buying. |
| [![Security](assets/security-desktop.jpg)](https://usetruelane.com/security)<br>**Security.** Controls in plain words, written for IT and finance review. | [![About and work](assets/work-desktop.jpg)](https://usetruelane.com/work)<br>**About and work.** A portfolio page: the problem, what was built and how it was checked. |

**On a phone.** The same pages, laid out again for one thumb.

<p>
<img src="assets/home-mobile.jpg" width="240" alt="Home page on a phone" />
<img src="assets/app-mobile.jpg" width="240" alt="Driver App page on a phone" />
<img src="assets/carriers-mobile.jpg" width="240" alt="Carrier Consulting page on a phone" />
</p>

## How it is built

- **Plain HTML, CSS and a little JavaScript.** No framework, no build step, no libraries to go stale.
- **One design system.** Shared tokens for colour, type and spacing in a single stylesheet, so every page feels like the same product.
- **Tools, not just text.** A draggable verdict card, a margin check, a fleet-size price calculator and a searchable integrations list, all in small scripts that keep what you type on the page.
- **Live public data.** This week's diesel price from the EIA and a carrier lookup from FMCSA, fetched by one small server function so the keys never reach a page.
- **Dark, and readable everywhere.** Strong contrast, keyboard focus states, reduced-motion support and a layout that holds from a phone to a wide monitor.
- **Short copy, one job per page.** The words were written alongside the design, not after it.
- **Video that behaves.** A clip grows out of its place in the page into a large phone or monitor, with its own controls, and shrinks back on close.
- **Forms that work.** Intake and beta-invite forms post to a form service, with a spam trap and a clear confirmation or error message.
- **Ready to share.** Titles, descriptions and a share card, so a link looks right when it is pasted into a message or a post.
- **Hosted on Vercel**, with clean URLs, caching and redirects from old addresses kept in the config.

## Run it

It is a folder of static files. Serve `site/` with any static server that supports clean URLs, for example `npx serve site`. To deploy, point a Vercel project at `site/`.

Three things are left out of this copy:

- **The form key.** The forms carry `YOUR_WEB3FORMS_ACCESS_KEY`. Put your own key from [web3forms.com](https://web3forms.com) in each `<form>` to make them send.
- **The product videos.** Watch them on the [live site](https://usetruelane.com/app).
- **The server function** behind the diesel price and the carrier lookup.

## Want a site like this?

I build and edit websites for small and mid-sized businesses, especially in freight, logistics and field services: a clear page that explains what you do, looks credible and gets people to call.

- A marketing site or landing page, from copy to launch
- Redesign or cleanup of a site you already have
- Booking and intake forms that actually reach you
- Speed, mobile and search-sharing fixes
- Ongoing edits when you need a change

**Christopher McDaniel** · Dallas–Fort Worth
[LinkedIn](https://www.linkedin.com/in/build-with-chris) · [Book a call](https://calendly.com/truelane) · c.mcdaniel.tx@outlook.com

---

<sub>© 2026 TrueLane. The site's code is shared here for viewing and reference. The TrueLane name, logo, copy and images are not licensed for reuse. See [LICENSE](LICENSE).</sub>
