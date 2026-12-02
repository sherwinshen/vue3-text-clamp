# Upgrading to 0.2.0

## From 0.1.2

Consumers declaring `^0.1.2` remain on the 0.1 line on re-resolution. Choose
`0.2.0` explicitly to opt in. The default import, `withInstall`, prop names
and defaults, named slot bindings and event names/payloads are retained. Both
`<text-clamp>` and `<TextClamp>` are registered. The Vue runtime peer range
remains `^3.2.37`; Vue 3.2.37 has an upstream strict TypeScript declaration
error fixed in Vue 3.2.39. New public typings can uncover existing misuse.

- Server HTML contains full escaped text; clamping happens once browser layout
  is available. There is no server-side layout event.
- Wait for the actual initial `clamp-change` value; the previous transient
  `true` for a short fitting string is intentionally removed.
- `autoResize` is still off by default. Rendered mutations inside a named
  slot are measured independently. Call exposed `refresh()` after external
  layout/style changes that leave the observed element size unchanged.
- For bundled code use the default ESM import, or
  `require("vue3-text-clamp").default`. For classic CDN scripts the UMD file
  uses `window["text-clamp"].default`; load Vue and resize-detector first.

## From 0.2.0-beta.1 / next

The stable version takes a different implementation path to avoid the beta's
long main-thread stalls in content-sized tables. Public props, slot fields,
events, type exports, registration, and the exposed `refresh()` method remain.

Do not count on identical layout results or performance. This version does not
use the beta's grouped probes, automatic parent/font invalidation, extended
horizontal-overflow handling for nowrap, or fractional box probes. Classic CDN
users moving from beta need the resize-detector global again as described above. A caller
needing the beta's specific behavior should test before changing or pin the
exact `0.2.0-beta.1`; a prerelease caret range may accept stable 0.2.0.
