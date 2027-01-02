// Layer: tooling (scripts/). Types for check-bundle-secrets.mjs so tests can import it.

/** Scans every file under `dir` recursively; returns the file count and each (file, marker) hit. */
export function findMarkers(
  dir: string,
  markers: string[],
): { files: number; hits: { file: string; marker: string }[] }
