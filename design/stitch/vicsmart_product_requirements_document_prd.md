# VicSmart — Product Requirements Document (PRD)

**Platform:** VicSmart — Solo YouTube Automation &amp; Production Studio  
**Owner / Lead Producer:** Victor (`victor@vicsmart.studio`)  
**Target Stack:** Next.js (App Router, TypeScript) + Tailwind CSS + PostgreSQL (Prisma) + Auth.js / Clerk + Stripe + Payoneer / Raenest Payouts  
**Document Version:** 1.0 (December 2026)

---

## 1. Executive Summary

**VicSmart** is a single-operator YouTube Automation service platform—not a multi-vendor marketplace or agency. It unifies:

1. **Public Marketing Website** (Landing Page, Services Catalog, Get Started)
2. **Client &amp; Admin Authentication Flows** (Sign Up, Email Verification, Login, Forgot/Reset Password, Admin Google SSO + 2FA)
3. **Client Portal** (Dashboard, Service Marketplace &amp; Detail, Orders &amp; Deliveries, 1-on-1 Messages with Custom Offers, Notifications, Profile &amp; Settings)
4. **Admin Studio Control Center** (Admin Dashboard, Services CRUD &amp; Analytics, Earnings &amp; Withdrawals, Account Settings &amp; 2FA)

All screens share one unified design system: light-first neutral surfaces, deep navy (`#0B1120`) high-contrast accents, electric blue (`#1D4ED8`) primary CTAs, `Manrope` display/headlines, `Instrument Sans` body UI, and `Red Hat Mono` for metrics, IDs, and timestamps.

---

## 2. User Roles &amp; Access Control

| Role               | Description                         | Auth Method                                                                                            | Access Scope                                                                                             |
| :----------------- | :---------------------------------- | :----------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------- |
| **Visitor**        | Prospective YouTube creator         | Public                                                                                                 | Landing Page, Services Catalog, Get Started                                                              |
| **Client**         | Registered creator (e.g., Maya Lin) | Email/Password + 6-digit email verification, or Google OAuth                                           | Client Portal (`/portal/*`), Orders, Inbox, Checkout, Profile/Settings                                   |
| **Admin (Victor)** | Solo studio owner &amp; producer    | Google SSO or Studio Email + Mandatory 2FA (Google Authenticator TOTP, Face ID / WebAuthn, or Passkey) | Admin Studio (`/admin/*`), Service management, Client replies, Custom Offers, Earnings &amp; Withdrawals |

---

## 3. Information Architecture &amp; Route Map

### 3.1 Public Website

- `/` — **Landing Page**: Hero with production composite, Trust strip, 8 image-led Service cards, Studio Showcase (`Inside VicSmart Studio`), 4-step workflow, Client Testimonials, Brand Carousel, FAQ accordion, Final CTA, 3-column VicSmart footer.
- `/services` — **Services Catalog**: Filterable grid (`All Services`, `Production`, `Growth & SEO`, `Management`) across 8 core YouTube Automation services.
- `/get-started` — **Get Started**: Onboarding entry point directing visitors to create a free client account or browse packages.

### 3.2 Authentication (No Top Navigation Bar)

- `/login` — **Client Login**: Continue with Google, Email/Password with reveal toggle, "Keep me signed in", link to `/forgot-password` and `/signup`.
- `/signup` — **Create a Free Account**: Continue with Google, Full Name, Email, Password + Confirm Password, Terms checkbox.
- `/verify-email` — **Verification Code**: 6-digit OTP input with auto-advance/paste support and resend link.
- `/forgot-password` — **Forgot Password**: Email input submitting to `/reset-link-sent`.
- `/reset-link-sent` — **Check Your Email**: Confirmation state with Open Email App, Resend Reset Link, and Try Another Email.
- `/reset-password` — **Set New Password**: New Password + Confirm Password with match validation and success redirect to `/login`.
- `/logout` — **Log Out**: Session termination confirmation.
- `/admin/login` — **Admin Login**: Continue with Google or Studio Email, routes to `/admin/2fa`.
- `/admin/2fa` — **Admin 2FA**: Tabbed verification (`Google Authenticator` 6-digit TOTP, `Face ID` / biometric prompt, `Passkey` / WebAuthn) + 30-day browser trust option.

### 3.3 Client Portal (`/portal/*`)

- `/portal/dashboard` — **Client Dashboard**: 4 KPI cards (`Active Orders`, `Awaiting Approval`, `Unread Messages`, `Completed Deliveries`), Active Orders list with 16:9 thumbnails &amp; status badges, Pending Custom Offer card with 1-click checkout.
- `/portal/services` — **Services Marketplace**: Browse all 8 fixed-scope gigs with cover images, ratings, delivery times, and starting prices.
- `/portal/services/[slug]` — **Service Description**: Breadcrumb, media gallery, seller bar, concise overview, 3-tier `Compare Packages` (`Basic`, `Standard`, `Premium`), FAQ accordion, client reviews, and sticky pricing/order card.
- `/portal/orders` — **Orders &amp; Deliveries**: Filterable order list (`In Progress`, `Awaiting Approval`, `Completed`), file downloads, 1-click approval, and revision requests.
- `/portal/messages` — **Messages**: Direct 1-on-1 thread with Victor, file attachments, and interactive in-chat **Custom Offer** cards (`Accept & Pay` / `Decline`).
- `/portal/notifications` — **Notifications**: Real-time alerts for deliveries, messages, and payment receipts.
- `/portal/profile` &amp; `/portal/settings` — **Profile &amp; Settings**: Channel details, notification preferences, password &amp; security.

### 3.4 Admin Studio (`/admin/*`)

- `/admin/dashboard` — **Admin Dashboard**: Studio availability toggle, active client orders, `Respond to clients` (`Messages` / `Briefs` tabs + `All` / `Unread` filters), and `Track your performance` analytics (`Earned in December`, `Active orders total`, `Response rate`, `Gig clicks`, `Gig views`).
- `/admin/services` — **Admin Services**: `Accepting Custom Orders` toggle, status tabs (`Active`, `Draft`, `Paused`), `Create a New Service` modal, and listings table (`Service`, `Views`, `Clicks`, `Orders`, `Cancellations`, row actions).
- `/admin/earnings` — **Admin Earnings &amp; Payment Analytics**:
  - KPI cards: `Available to withdraw` (with `Withdraw` button), `Earned in December`, `Total earnings (2026)`.
  - `Payout methods` card: **Payoneer** (`victor@vicsmart.studio`, Default) and **Raenest** (`USD Account ••4821`, Connected) + large `Withdraw Funds` button opening the withdrawal modal.
  - `Monthly Revenue Analytics` bar chart (6m / 12m selector) + `Revenue by Service` breakdown.
  - `Payment & Payout History` table with `All` / `Successful` / `Pending` filters (strictly `Pending` and `Successful` statuses).
- `/admin/settings` — **Admin Account Settings**: Full-width studio profile (`Victor`, tagline, location, languages), `About`, `Portfolio of past projects`, `Work experience`, 3-column `Skills and expertise`, and `Security & 2FA` management (Google Auth, Face ID, Passkey).

---

## 4. Core Functional Requirements

### 4.1 8 Core YouTube Automation Services

1. **YouTube Video Editing** (`3d delivery`, from `$240`)
2. **Thumbnail Design** (`24h delivery`, from `$65`)
3. **Scriptwriting** (`2d delivery`, from `$140`)
4. **YouTube SEO** (`2d delivery`, from `$95`)
5. **Channel Management** (`Monthly`, from `$1,200`)
6. **Channel Setup &amp; Optimization** (`3d delivery`, from `$180`)
7. **Channel Monetization** (`5d delivery`, from `$320`)
8. **Channel / Video Promotion** (`3d delivery`, from `$190`)

### 4.2 Order &amp; Custom Offer Lifecycle

- **Fixed-Scope Order**: Client selects tier (`Basic` / `Standard` / `Premium`) -&gt; Stripe Checkout -&gt; Order created as `In Progress` -&gt; Victor uploads deliverables -&gt; Status becomes `Awaiting Approval` -&gt; Client approves (`Completed`, 2 revision rounds included).
- **Custom Offer**: Client messages Victor -&gt; Victor sends structured Custom Offer in chat (scope, deliverables, turnaround, price) -&gt; Client clicks `Accept & Pay` -&gt; converts to active Order.

### 4.3 Payments &amp; Payouts

- **Client Payments**: Stripe Checkout (cards, Apple Pay, Google Pay) with downloadable PDF receipts.
- **Admin Payouts**: Victor withdraws from `Available to withdraw` balance via **Payoneer** or **Raenest**; withdrawal creates a `Pending` payout row in `Payment & Payout History` until settled as `Successful`.

---

## 5. Recommended Tech Stack &amp; VS Code Setup

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Styling:** Tailwind CSS (import tokens from `tailwind.config.js` in the workspace)
- **Database &amp; ORM:** PostgreSQL (Supabase or Neon) + Prisma ORM
- **Authentication:** Auth.js (NextAuth v5) or Clerk with Google OAuth, TOTP (`otplib`), and WebAuthn/Passkeys (`@simplewebauthn/server`)
- **Payments &amp; Payouts:** Stripe (`stripe` SDK + webhooks) + Payoneer / Raenest payout tracking
- **File Storage:** Cloudflare R2 or AWS S3 (presigned URLs for raw footage &amp; 4K deliverables)
- **Email:** Resend + React Email (OTP verification, reset links, order notifications)
- **VS Code Extensions:** ESLint, Prettier, Tailwind CSS IntelliSense, Prisma, Error Lens

---

## 6. Core Data Models (Prisma Schema Outline)

- `User` (`id`, `name`, `email`, `passwordHash`, `role: CLIENT | ADMIN`, `avatarUrl`, `emailVerified`, `twoFactorEnabled`, `totpSecret`, `createdAt`)
- `PasskeyCredential` (`id`, `userId`, `credentialId`, `publicKey`, `counter`, `transports`)
- `Service` (`id`, `slug`, `title`, `category`, `status: ACTIVE | DRAFT | PAUSED`, `coverImageUrl`, `views`, `clicks`, `tiersJson`, `createdAt`)
- `Order` (`id`, `orderCode`, `clientId`, `serviceId`, `tierName`, `priceCents`, `status: IN_PROGRESS | AWAITING_APPROVAL | COMPLETED`, `dueDate`, `revisionsUsed`, `createdAt`)
- `Deliverable` (`id`, `orderId`, `fileName`, `fileUrl`, `fileSizeBytes`, `uploadedAt`)
- `Message` (`id`, `threadId`, `senderId`, `body`, `attachmentUrl`, `customOfferJson`, `createdAt`)
- `Transaction` (`id`, `userId`, `orderId`, `type: PAYMENT | PAYOUT`, `method: STRIPE | PAYONEER | RAENEST`, `status: PENDING | SUCCESSFUL`, `amountCents`, `createdAt`)

---

## 7. Phased Build Plan in VS Code

1. **Phase 1 — Project &amp; Design System Setup**: Initialize Next.js + TypeScript + Tailwind CSS, port `tailwind.config.js` tokens, Google Fonts (`Manrope`, `Instrument Sans`, `Red Hat Mono`), and shared `Header` / `Footer` / `AuthLayout` shells.
2. **Phase 2 — Database &amp; Authentication**: Set up Prisma + PostgreSQL, implement `/login`, `/signup`, `/verify-email`, `/forgot-password`, `/reset-link-sent`, `/reset-password`, plus `/admin/login` and `/admin/2fa` (TOTP + WebAuthn).
3. **Phase 3 — Public Site &amp; Marketplace**: Build `/`, `/services`, `/get-started`, and `/portal/services/[slug]` backed by `Service` records.
4. **Phase 4 — Client Portal &amp; Messaging**: Implement `/portal/dashboard`, `/portal/orders` (deliverable uploads/approvals), `/portal/messages` (real-time or polling + Custom Offer cards), and Stripe Checkout webhooks.
5. **Phase 5 — Admin Studio &amp; Analytics**: Implement `/admin/dashboard`, `/admin/services` (CRUD + views/clicks tracking), `/admin/earnings` (analytics + Payoneer/Raenest withdrawal modal), and `/admin/settings`.
