# ArchCanvas

A shared architecture workspace. Drag services onto a canvas, connect them, and
the topology is validated against secure-by-design rules **in real time** —
findings surface on the node itself. Multiple people can edit the same board at
once, with live presence and cursors.

A focused reference slice, with the interactive Angular frontend as the centre
of gravity.

## Two things worth looking at

**1. Graph reachability validation (backend).**
The interesting checks here aren't per-resource config — they're about the
*shape* of the architecture: can traffic reach a data store from the internet?
`GraphContext` (`packages/api/src/validation/graph-context.ts`) runs one BFS from
every internet node and hands the reachable set to every rule, so the whole pass
stays linear as the rule set grows. The rules
(`packages/api/src/validation/rules/`) then read that set — e.g. "a database in
`reachableFromInternet` is exposed." Fully unit-tested, including direction and
cycle handling.

**2. Real-time collaboration + interactive canvas (frontend).**
`CanvasStore` (`packages/web/.../canvas-store.service.ts`) is the single source of
truth. Every edit is a `CanvasOp` that mutates signal state, is broadcast to
collaborators over a typed socket.io channel, and schedules a **debounced**
re-validation (`debounceTime` + `switchMap`, so a drag doesn't spam the API and
stale responses are cancelled). Remote ops are applied with `broadcast: false`,
so there's no echo loop. The gateway
(`packages/api/src/collaboration/collaboration.gateway.ts`) relays ops and
cursors room-by-room and rebroadcasts presence on join/leave.

## Data flow

```
 Angular canvas ──CanvasOp──► CanvasStore ──┬─► ValidationApi ─POST /validate─► RuleEngine (BFS + rules)
      ▲  ▲                                   │        ◄──── findings + per-node status ─────────┘
      │  └── remoteOp ◄── socket.io ◄────────┴─► CollaborationService ─► WebSocket gateway ─► other clients
      └────────────────── presence + cursors ◄────────────────────────────────────────────────┘
```

## Layout

| Package | What it is |
|---|---|
| `packages/shared` | Graph model, findings, canvas ops, and **typed socket.io event maps** shared by gateway + client. |
| `packages/api` | NestJS: reachability validation, WebSocket collaboration gateway, DynamoDB board store. |
| `packages/web` | Angular 18 standalone/signals: interactive canvas, presentational node, store, realtime + validation services. |

## Run it

```bash
npm install
npm run build --workspace @archcanvas/shared
docker compose up                # DynamoDB Local + API (REST + WebSocket)
npm run start:web                # Angular canvas on :4200
npm test                         # reachability + validation specs
```

Open the app in two browser windows to see live presence, shared edits, and
cursors.

## How this maps to the role

- **Angular + HTML5/CSS3** — an interactive drag-and-connect canvas built from
  signals, a presentational node component, and an SVG edge layer. This is the
  "translate product designs into interactive applications" part of the JD.
- **TypeScript / NestJS typed APIs** — validation REST endpoint plus a fully typed
  WebSocket gateway; the socket event maps are shared, so client/server contracts
  are compile-checked.
- **Event-driven** — real-time collaboration over socket.io rooms.
- **Performance optimization** — reachability computed once per pass; validation
  debounced with in-flight cancellation; moves broadcast without re-validating.
- **NoSQL** — DynamoDB board store behind a swappable port.

## Deliberately out of scope

Auth (OIDC/SAML), conflict resolution beyond last-write-wins (a CRDT would slot in
at the `CanvasOp` layer if edit granularity ever demanded it), board revision
history, and Redis-backed presence for multi-instance fan-out. Each has a marked seam.
