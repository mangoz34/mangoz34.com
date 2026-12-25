# AGENTS.md — mangoz34.com

Shared project instructions for Codex, Google Antigravity, and other coding agents. Apply these regardless of agent or model. Keep this file concise and durable; put evolving implementation details in docs.

## Before working
- Inspect the current branch, git status, recent commits, and relevant source files. Preserve owner and other agents' changes.
- Read docs/v2-design-system-plan.md for the latest design-system roadmap, docs/v2-agent-handoff.md for design intent, and docs/v2-refactor-plan.md for current priorities. The latest owner instructions take precedence over older plans.
- Read docs/design-system.md and docs/development-status.md when they exist. If documentation conflicts with actual code, verify and report the discrepancy.

## Product and visual direction
- Keep the site personal. Make photography, the journal and software projects easy to discover. Keep Home concise.
- Preserve Minimal Editorial: shared background, open layouts, typography, whitespace, fine rules, Geist/Geist Mono and restrained mango accent. Avoid decorative cards, heavy shadows, excessive pills and motion.
- Keep the alternating Photography and Journal covers on Home. Preserve the gallery grid, album filters, lightbox and access to Projects from Journal. About emphasizes personal journey.
- Light/dark/system, default system, persistent preference; maintain existing three-way control and accessible reduced-motion behavior.
- Preserve existing D1 and R2 photo storage. No writing system, CMS, additional database or content expansion unless requested. Never invent owner photographs, project metrics or employer details.

## Engineering conventions
- Follow Foundations / Components / Patterns architecture in the design-system plan. Reuse existing tokens and primitives; extract genuine duplication only.
- Preserve current Next.js App Router, React, TypeScript and styling stack. Prefer server components; client components only for browser state and interaction.
- No Astryx fork, installation, framework upgrade or new dependency without owner approval. Astryx is a reference, not a required dependency. Retain license notices if copying code.
- Use semantic HTML, keyboard focus, accessible names, responsive layout, reduced motion, image dimensions and safe loading behavior.
- Photo locations must be public city-level metadata; do not publish private GPS or fake photo records. Keep gallery/map behavior functional with empty data.

## Verification and Git
- Start feature branches from plan/personal-site-next and target it for review unless the owner directs otherwise. Keep refactor/v2 as a historical reference. Never merge into main or deploy without explicit approval. Do not discard uncommitted work.
- Follow Conventional Commits (e.g. `feat:`, `fix:`, `refactor:`, `docs:`, `test:`, `chore:`) with a concise, imperative subject line; keep commits focused and explain non-obvious context in the body when needed.
- Inspect package.json before running commands. Run npm ci as needed, npx tsc --noEmit, npm run lint and npm run verify:release (includes build). Inspect mobile/desktop and light/dark when tooling permits.
- Do not claim a test passed unless actually run. Report blockers, regressions and assumptions. Keep changes focused; avoid unrelated formatting or cleanup.
- After meaningful changes update the relevant design docs and docs/development-status.md with summary, verified checks, known issues and next step. Do not mark unverified work complete.
- Keep this shared file tool-neutral; do not duplicate its rules into tool-specific configuration without a concrete need.
