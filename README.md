# IRON DISTRICT

IRON DISTRICT is a fictional combat sports gym website and connected owner management demo built by [Hands in the Smoke](https://handsinthesmoke.com). It shows how a gym's public website can connect to its daily operations, from a visitor requesting a trial to an owner reviewing that request.

Live site: [iron-district.handsinthesmoke.com](https://iron-district.handsinthesmoke.com)

Hosted Sites URL: [iron-district-hits-demo.dbjerkhoel.chatgpt.site](https://iron-district-hits-demo.dbjerkhoel.chatgpt.site)

## What it does

- Public pages for programs, class schedules, coaches, fighters, events, memberships, merchandise, and inquiries.
- Interactive coach and fighter selectors, individual profiles, and connected fight cards and championship records.
- A four-step fictional trial request workflow with sample contact details.
- A guided walkthrough that follows a trial request into the Owner Command Center, with exit, resume, and restart controls.
- Owner tools for inquiries, trials, classes, memberships, programs, coaches, fighters, champions, events, products, and orders.
- Website content drafts and publishing previews, session-local image uploads with framing controls, team permissions, simulated finances, and activity history.
- Reset Demo restores the fictional seed data for the current visitor's session.

All business records and transactions are fictional. Changes use browser-session storage rather than shared customer records. The demo does not send real messages, collect payments, activate memberships, or fulfill orders. Temporary uploads stay in the visitor's browser session and can be cleared by Reset Demo.

## Technology

- TypeScript, React 19, and Next.js App Router conventions running through Vinext and Vite.
- Tailwind CSS 4, shared UI components, Lucide icons, and Recharts.
- A shared typed demo model in `app/demo-context.tsx`, used by public pages and Admin workspaces.
- Browser `sessionStorage` for isolated demo state.
- Cloudflare Worker build tooling and Wrangler local previews, published through Sites.
- ESLint, TypeScript checks, and Node's built-in test runner.

The starter includes optional D1/Drizzle and authentication utilities. This demo's hosting manifest has no D1 or R2 binding, and public owner demo access requires no credentials.

## Run locally

Use Node.js 22.13.0 or newer.

```sh
npm ci
npm run dev
```

Open the loopback URL printed by the development server. No production credentials or real customer data are required for the fictional demo.

To validate and preview a production build:

```sh
npm run typecheck
npm run lint
npm test
npm run build
npm start
```

`npm start` runs the built Worker locally through Wrangler; it does not deploy. Sites deployment uses the existing project identity in `.openai/hosting.json`. A GitHub push alone does not publish the website.

## Project structure

- `app/`: public routes, owner workspaces, shared demo state, and site styling.
- `components/`: guided walkthrough, demonstration navigation, image management, and shared UI.
- `public/`: branded imagery and other public assets.
- `tests/`: demo regression checks.
- `scripts/` and `build/`: framework, preview, and Sites build support.

## Repository and maintenance

Private repository: [dbjerkhoel-lgtm/iron-district](https://github.com/dbjerkhoel-lgtm/iron-district).

Preserve the project's history and existing Sites identity. Keep each finished change committed and pushed to this repository. Check remote changes before starting new work, avoid force pushes, and validate changes before pushing. Deploy the existing Site only when requested or authorized.

Never commit secrets or genuine client/customer data. Environment files, `.dev.vars`, dependencies, private keys, local storage, and common data/export directories are ignored. Ignore rules do not remove files that are already tracked: review staged changes and history before publishing.

IRON DISTRICT is a demonstration of Hands in the Smoke's work, not a real gym or an offer of training services. People, testimonials, schedules, records, pricing, and financial data are illustrative.
