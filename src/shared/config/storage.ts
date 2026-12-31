/* shared/config — the one place that names the app's database, its version
   and its stores, and hands out the one lazy storage instance every entity
   uses by default. Store names are business words, so they live here and not
   in src/shared/libs/storage. */
import { createIndexedDbDriver, createStorage, type Storage } from '@shared/libs/storage';

/** Database on the phone. A new store means: add its name to STORES and
    raise DB_VERSION by 1 — a forgotten bump surfaces as
    StorageError('unknown-store') on the first write, never as silent loss.
    bodyWeight arrived in task 05 (version 2), plan in task 07 (version 3),
    workout in task 08 (version 4).
    Stores that later tasks add:
    exercise (03), review (13), food (15) — each
    with a DB_VERSION bump. */
export const DB_NAME = 'gym-app';
export const DB_VERSION = 4;

export const STORES = {
  profile: 'profile',
  settings: 'settings',
  bodyWeight: 'bodyWeight',
  plan: 'plan',
  workout: 'workout',
} as const;

export type AppStore = (typeof STORES)[keyof typeof STORES];
export const RECORD_STORES: readonly AppStore[] = [
  STORES.profile,
  STORES.settings,
  STORES.bodyWeight,
  STORES.plan,
  STORES.workout,
];

let storage: Storage | null = null;

/** The one storage of the app, opened on first use. Constructing the driver
    does not touch `indexedDB` (the driver opens lazily), so importing and
    even calling this in a node test is safe. In a browser without IndexedDB
    every call rejects StorageError('unsupported') — no entity falls back to
    memory. */
export function getStorage(): Storage {
  storage ??= createStorage(
    createIndexedDbDriver({ name: DB_NAME, version: DB_VERSION, stores: RECORD_STORES }),
    RECORD_STORES,
  );
  return storage;
}
