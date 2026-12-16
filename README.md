# VicSmart

Solo YouTube production studio: public website, client portal and admin studio.
Requirements: VicSmart PRD v2.0. Design: FrameCraft design system (see `docs/design-tokens.md`).

## Stack

Next.js 16 (App Router, Cache Components) · TypeScript · Tailwind CSS v4 · pnpm

## Scripts

| Command                                        | What it does                        |
| ---------------------------------------------- | ----------------------------------- |
| `pnpm dev`                                     | Dev server on http://localhost:3000 |
| `pnpm build` / `pnpm start`                    | Production build / serve            |
| `pnpm lint` · `pnpm typecheck` · `pnpm format` | Quality checks                      |

## Structure

```
src/app/(public)/     public site (shared header/footer)
src/components/ui/    design-system components (button, form, accordion, section header)
src/components/home/  homepage sections
src/content/site.ts   draft marketing copy + seed service data (needs owner approval)
src/lib/              helpers (cn, money formatting)
```

## Content rules

No invented testimonials, logos, ratings or results. Testimonials and brand sections stay hidden
until verified, permissioned entries are added in `src/content/site.ts`.
