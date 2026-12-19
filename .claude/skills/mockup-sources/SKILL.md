---
name: mockup-sources
description: Where to get royalty-free device and branding mockups (MacBook, laptop, iPhone, signage, packaging) for Shehbaz's portfolio sites, and how to use them. Use when a task needs mockups to present a website, app, logo or brand.
---

# Mockup sources

Shehbaz's preferred royalty-free mockup sites. Check each item's licence before using it: free plans on Freepik and Vecteezy usually need attribution.

| Site | Good for | Link |
|---|---|---|
| GraphicBurger | Free PSD device, branding and stationery mockups | https://graphicburger.com/ |
| Mockup World | 350+ free MacBook and laptop PSD mockups, plus devices and print | https://www.mockupworld.co/ (laptops: https://www.mockupworld.co/free/category/laptop/) |
| Mockups Design | Free high-res PSD mockups for branding and devices | https://mockups-design.com/ |
| Freepik | Huge library of PSD and photo mockups (attribution on free plan) | https://www.freepik.com/free-photos-vectors/mockup |
| Vecteezy | PSD, vector and photo mockups (attribution on free plan) | https://www.vecteezy.com/free-psd/mockup |

## How to use them

1. **Static mockups (case-study images, social posts):** download the PSD, open it in Photoshop or Photopea, double-click the smart object, paste a 2× screenshot of the site or design, save, then export as WebP (about 2400px wide, quality 80).
2. **Animated mockups on a website:** PSD mockups can't move. Use the code-built device frames instead:
   - In the `web` repo, `app/components/DeviceShowcase.vue` draws a MacBook and an iPhone in HTML/CSS. The screens scroll through full-page screenshots, the laptop leans up on scroll, and it tilts with the pointer.
   - Add a project's live site under `live` in `app/data/site.ts`. Fields: `url`, `host`, `desk`, `phone` and `accent`.
   - Take the screenshots with Playwright:
     - Desktop: viewport 1440×900. Mobile: 390×844.
     - Use `deviceScaleFactor: 2`, `fullPage: true`, and scroll the page once first so lazy content loads.
   - Resize the screenshots: 1440px wide for desktop, 585px wide for mobile. Save them as WebP in `public/shots/`.
3. **Brand mockups (signage, packaging, cards):** the `gfxportfolio` repo renders them from HTML/CSS 3D scenes with Playwright (`brand/feroferto/src/mockups.html`). Use a PSD from the sites above when you need a photographic scene instead.

## Notes

- Network: this cloud environment may block these sites. If a download is refused, ask Shehbaz to download the PSD and upload it, or to allow the host in the environment's network settings.
- Never use mockups that carry another brand's logo or watermark in the final image.
