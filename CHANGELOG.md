# Changelog

## 0.2.0

This opt-in minor follows the synchronous implementation used by npm 0.1.2;
it is **not** a promotion of the batched 0.2.0-beta.1 implementation. See
[compatibility and upgrade notes](./COMPATIBILITY.md).

- Render the input text during SSR and initial expansion. Reapply text changes while expanded and clear stale text when the input becomes empty, including nullish async values.
- Reapply the max-height constraint after collapse, compare scrolling and available height using the same box, and handle zero retained characters at the start and middle.
- Keep emoji and combining characters intact at truncation boundaries.
- Recheck rendered changes inside named slots and bound the reconciliation of slots that depend on the clamped state.
- Clean up resize observation when disabled, cleared, or unmounted, and emit the actual initial clamp state without a transient false-positive event.
- Preserve both global names, the beta's explicit `refresh()` method and public types, and support native Node ESM and CommonJS entries without removing historical browser artifacts.
