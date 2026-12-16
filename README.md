# Tallymind

Tallymind is a free tool that shows engineering teams how much they could save on their LLM API bill: which cheaper models meet their quality bar, which pricing levers (caching, batch, routing) they are missing, and the monthly and yearly total.

> Work in progress for the Credex Web Development Intern assignment (Round 1). Screenshots, demo video, live URL and the Decisions section are added as the build progresses.

## Quick start

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # cost engine tests
npm run typecheck
npm run lint
```

## Where things live

- `src/lib/pricing/catalog.ts`: every model price, each traced to `PRICING_SOURCES.md`
- `src/lib/engine/`: the deterministic cost engine (no LLM involved)
- `src/lib/engine/assumptions.ts`: every number the engine assumes rather than reads from a price page
