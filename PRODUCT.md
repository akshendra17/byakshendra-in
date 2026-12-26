# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Primary: hiring managers and recruiters landing on byakshendra.in to judge Akshendra's work and find a resume.

Secondary: people opening TxnNova or later products from the same hub.

## Product Purpose

byakshendra.in is Akshendra's public portfolio hub. It presents shipped and upcoming web products, a TxnNova case study, and a path to the resume and contact details.

Success: a hiring visitor can identify who this is, inspect TxnNova, find the resume, and make contact without hunting.

## Positioning

The hub is an eye-level night street, not a generic project list. Each real destination is a building across the wet road. Future products occupy a shuttered loft until they exist.

## Operating Context

Static Vite + React site. No backend. Contact is mailto and a postbox that copies the address. GitHub is an external link from a sidewalk totem. TxnNova lives at txnnova.byakshendra.in. Case study route: `/projects/txnnova`.

## Capabilities and Constraints

Confirmed:
- Home, TxnNova case study, resume room, and 404.
- TxnNova is live. MyProfile is omitted until the owner asks to show it.
- Library is the resume. Resume PDF is not in the repo yet; the library must not pretend a file exists.
- Contact and GitHub sit as street furniture, not as fake buildings.
- Bank clock follows the city clock: start from local time, then one real minute equals one city hour.
- Stack is Vite, React, TypeScript, Three.js, React Three Fiber, drei, postprocessing, and Tailwind CSS.

Undecided:
- Resume PDF file and publish date
- Future product names for the shuttered loft

## Brand Commitments

- Name: Akshendra
- Domain: byakshendra.in
- Fresh visual world. Do not revive the old desert, bento, tunnel, or flat side view street.
- User-pinned scene: a true 3D interactive isometric diorama of a floating city block.

## Evidence on Hand

- Site copy and project data: `src/data/projects.ts`
- TxnNova dashboard screenshot: `public/txnnova-dashboard.png`
- Case study copy in `src/data/projects.ts`
- Contact: kumar.akshendra201@gmail.com
- GitHub: https://github.com/akshendra17
- Role line sourced from the earlier personal site: Developer
- Favicon: `public/favicon.svg`

Absent, do not invent: resume PDF, testimonials, user counts, press, portrait.

## Product Principles

1. Real destinations only. The loft stays unnamed until a product exists.
2. Hiring path stays obvious: identity, work, resume, contact.
3. Facts stay sourced. Missing facts stay marked placeholders.
4. The island is the homepage. Inner pages belong to the same midnight block.
5. Case study and 404 keep a way back to the island.

## Accessibility & Inclusion

Keyboard access to every destination. Visible focus. `prefers-reduced-motion` shortens camera travel. Contrast must hold on the midnight HUD and inner pages.
