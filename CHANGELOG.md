# Changelog

## 0.1.3

- Render the input text during SSR and initial expansion. Reapply text changes while expanded and clear stale text when the input becomes empty.
- Reapply the max-height constraint after collapse, compare scrolling and available height using the same box, and handle zero retained characters at the start and middle.
- Keep emoji and combining characters intact at truncation boundaries.
- Clean up resize observation when disabled, cleared, or unmounted, and emit the actual initial clamp state without a transient false-positive event.
- Keep the old global name and add PascalCase resolution. Provide a native Node ESM and CommonJS package entry without removing the existing browser files. The public props, slots, defaults, and event signatures stay the same.
- Keep the legacy synchronous per-instance layout path; no Next batching or frame slicing. Standalone changes inside a slot that leave the measured root unchanged are not included in this maintenance release.
