# PuddingNav

简体中文: [README.md](./README.md) | **English**

> Live Demo: [https://nav.coffeepudding.top/](https://nav.coffeepudding.top/)

A clean, lightweight static web directory and personal browser start page built with **Next.js 16 (Static Export)**, **React 19**, and **Tailwind CSS v4**.

It works both as a public navigation site and as your personal browser start page—public bookmarks are loaded from static seed JSON, while your private bookmarks, hidden items, custom ordering, and preferences live strictly in your browser's `localStorage`.

## Preview

| Light Mode | Dark Mode |
| --- | --- |
| ![PuddingNav Light Mode](./docs/preview-light.png) | ![PuddingNav Dark Mode](./docs/preview-dark.png) |

## Features

- **Public Directory + Local Private Layer**: Displays built-in public links out of the box; you can add local private bookmarks, custom categories, pin frequent links, or hide items in your own browser without touching the repository.
- **Drag-and-Drop Sorting & Flexible Views**: Reorder sidebar categories and bookmark cards via drag-and-drop (independent pinned order; regular items can move across categories). Top-level categories support **All / By Subcategory** grouping and per-section **Card / Icon** view modes.
- **Fast Search**: Real-time multi-keyword local bookmark search across all languages, or switch between Google, Bing, DuckDuckGo, GitHub, and Bilibili. Press `/` to focus and `Esc` to clear.
- **Multilingual & Themeable**: Built-in Simplified Chinese, English, and Japanese UI, multilingual editing for bookmark/category titles and descriptions, Light/Dark/System theme modes, and 18 accent colors.
- **JSON Backup & Restore**: One-click JSON export and import for cross-device backup or turning your curated setup into a new default seed.
- **Local Favicons & Static SEO**: Includes a high-resolution favicon sync script (`npm run sync:favicons`), plus build-time `sitemap.xml`, `robots.txt`, `manifest.webmanifest`, Open Graph / Twitter cards, and JSON-LD structured data.

## Quick Start

### Requirements

- Node.js 20+
- npm (or any compatible package manager)

### Local Development

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev
```

Open `http://localhost:3000` in your browser.

### Customize as Your Own Start Page

1. **Update site metadata**: Edit `src/lib/config.ts` with your repository URL, site title, description, and default domain.
2. **Customize default bookmarks**: Edit `src/data/nav-seed.json` (or organize bookmarks in the UI, export via **Settings → Data & Migration → Download JSON Backup**, and replace `nav-seed.json`).
3. **Download site favicons locally**: Run the favicon sync script to fetch high-resolution icons into `public/favicons/`:

```bash
npm run sync:favicons
```

4. **Replace brand logo (optional)**: Replace the files in `public/logo/` and `src/app/` (`favicon.ico`, `icon1.png`, `icon2.png`, `apple-icon.png`).

### Static Build & Deployment

Static export (`output: "export"`) is enabled by default. Running `npm run build` outputs a pure static site to `out/`:

```bash
# Lint check (optional)
npm run lint

# Build static export into out/
npm run build
```

You can deploy `out/` to **Cloudflare Pages**, **Vercel**, **Netlify**, or any static file server (e.g. Nginx on a VPS). Set `NEXT_PUBLIC_SITE_URL` during build so canonical URLs, `sitemap.xml`, and social cards use your production domain:

```env
NEXT_PUBLIC_SITE_URL=https://your-domain.com
```

## Project Structure

```text
.
├── .github/workflows/              # GitHub Actions (CI checks & auto-deploy to VPS on master)
├── next.config.ts                  # Next.js config (static export via output: "export")
├── package.json                    # Dependencies and scripts (dev / build / lint / sync:favicons)
├── docs/                           # Light & Dark mode preview screenshots for README
├── scripts/
│   └── sync-favicons.mjs           # Downloads high-res favicons locally and prunes unused icons
├── public/
│   ├── favicons/                   # Cached favicons for bookmarked sites
│   └── logo/                       # Multi-size brand logos (Sidebar, PWA manifest, OG cards)
└── src/
    ├── app/
    │   ├── layout.tsx              # Root layout, SEO metadata, and anti-flash accent script
    │   ├── page.tsx                # Home page entry (validates seed JSON & injects JSON-LD)
    │   ├── globals.css             # Tailwind v4 styles, Light/Dark tokens, and 18 accent palettes
    │   ├── favicon.ico / icon*.png / apple-icon.png  # Browser & mobile app icons
    │   ├── robots.ts / sitemap.ts  # Static robots.txt and sitemap.xml routes
    │   ├── manifest.ts             # PWA Web App Manifest
    │   └── opengraph-image.tsx / twitter-image.tsx   # Static social share card generators
    ├── data/
    │   └── nav-seed.json           # Default public categories, bookmarks, and preferences
    ├── hooks/
    │   ├── useNavStore.ts          # Bookmark/category store merging seed data with localStorage
    │   └── useFlipLayout.ts        # FLIP displacement animation hook for drag-and-drop sorting
    ├── lib/
    │   ├── config.ts               # Site URL, SEO config, and repository URL
    │   ├── icons.tsx               # Category icon key to Lucide icon mapping
    │   ├── seo/og.tsx              # Shared Open Graph / Twitter image renderer
    │   ├── data/
    │   │   ├── schema.ts           # Zod schemas and TypeScript data types
    │   │   ├── repository.ts       # Static seed + browser localStorage hybrid repository
    │   │   ├── migration.ts        # JSON export/import and schema version migration pipeline
    │   │   └── category-tree.ts    # Two-level category tree builder
    │   └── i18n/
    │       ├── context.tsx         # Lightweight i18n React Context synced with localStorage
    │       ├── types.ts            # Locale types and localized text resolver
    │       ├── dictionaries.ts     # Dictionary aggregator
    │       └── locales/            # Per-language UI dictionaries (zh-CN.ts / en.ts / ja.ts)
    └── components/
        ├── providers/AppProviders.tsx      # Theme, i18n, and Tooltip client providers
        ├── layout/                         # Sidebar, FloatingActionDock, and LanguageMenu
        ├── common/                         # SiteFavicon fallback chain & LocalizedTextInput
        ├── startpage/                      # SearchBar, BookmarkCard, main workspace & modals
        └── ui/                             # Radix UI primitive wrappers
```

## License

Released under the [MIT License](./LICENSE). Feel free to use, modify, and build upon this project.
