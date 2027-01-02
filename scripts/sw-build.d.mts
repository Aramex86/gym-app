// Layer: tooling (scripts/). Types for sw-build.mjs so vite.config.ts and tests can import it.
import type { Plugin } from 'vite'

/** Sorted precache URLs from outDir-relative paths; drops sw.js, maps and .vite/**. */
export function precacheList(relPaths: string[]): string[]
/** 12-hex-char SHA-256 over entries sorted by path. */
export function cacheVersion(entries: { path: string; bytes: Uint8Array }[]): string
/** Replaces both sw.js placeholders; throws unless each is found exactly once. */
export function injectManifest(source: string, urls: string[], version: string): string
/** Vite build plugin that emits sw.js and injects the manifest. */
export function serviceWorkerPlugin(): Plugin
