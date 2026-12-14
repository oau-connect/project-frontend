# Project overview

OAU Connect is a mobile-first campus tutorial discovery, enrolment, payment and attendance PWA.

Frontend: React, JavaScript, Vite, React Router and CSS.

Backend: Node.js, TypeScript, Express, PostgreSQL, Prisma, JWT and Novac.

# Mandatory engineering principles

- UWC — Understandable and Well-explained Code: explain important implementation decisions.
- RC — Readable Code: prioritize simplicity, clarity and maintainability.
- FTFD — Follow The Figma Design: preserve existing mobile and desktop layouts, typography, colors, assets and responsive behavior.
- SSOT — Single Source of Truth: avoid duplicated state and conflicting data sources.
- TBD — Test Before Delivery: verify implementations and report actual test results.
- ST — Systems Thinking: consider how changes affect interconnected features.
- NHD — No Hardcoded Data: remove simulated production information as its authoritative backend integration becomes available.
- DSH — Dynamic State Handling: implement loading, success, empty and error states for asynchronous operations.
- MUI — Motion User Interface: provide consistent, purposeful, accessible animations and interaction feedback.

# Integration rules

- Use actual backend API contracts.
- Never invent endpoints, fields or response structures.
- Centralize HTTP requests and authentication handling.
- Treat the backend as the authoritative source for accounts, enrolments, payments and attendance.
- Never confirm payments using frontend simulation.
- Never expose database credentials, JWT secrets or payment-provider secrets.
- Preserve existing PWA functionality.
- Do not cache sensitive API responses indiscriminately.
- Include appropriate loading, empty, error and success states.
- Avoid unrelated refactoring or visual redesigns.
- Do not modify backend files without explicit approval.
- Do not commit or push without explicit approval.
- Report blockers and unsupported backend features.
- Never claim tests passed unless they were actually executed.
- Preserve existing uncommitted user changes.

# Workflow

Before implementing a feature, inspect the relevant frontend and backend source files.

Explain the proposed changes, implement only the approved scope, run appropriate checks and report the changed files and test results.
