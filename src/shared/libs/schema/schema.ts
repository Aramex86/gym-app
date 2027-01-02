/**
 * Layer: shared/libs. A tiny hand-written validator used by the server (api/) and the app.
 * WHY: plan step 2 - no package, no business words; the server imports this file, so
 * imports in this folder are relative with the `.js` extension.
 */

/** One validation failure. Never holds the received value, so it is safe to log. */
export interface Issue {
  path: string;
  expected: string;
}

/** Result of a parse: the typed value, or the first issue found. */
export type ParseResult<T> = { ok: true; value: T } | { ok: false; issue: Issue };

/** A validator for values of type T. `path` is the location used in issues (default `$`). */
export interface Schema<T> {
  parse(value: unknown, path?: string): ParseResult<T>;
}

/** The TypeScript type a schema accepts. */
export type Infer<S> = S extends Schema<infer T> ? T : never;

const fail = (path: string, expected: string): { ok: false; issue: Issue } => ({
  ok: false,
  issue: { path, expected },
});

const pass = <T>(value: T): ParseResult<T> => ({ ok: true, value });

function make<T>(fn: (value: unknown, path: string) => ParseResult<T>): Schema<T> {
  return { parse: (value, path = '$') => fn(value, path) };
}

/** Schema builders. Each builder reports the first issue only. */
export const s = {
  string(opts: { min?: number; max?: number } = {}): Schema<string> {
    return make((v, path) => {
      if (typeof v !== 'string') return fail(path, 'string');
      if (opts.min !== undefined && v.length < opts.min) return fail(path, `length >= ${opts.min}`);
      if (opts.max !== undefined && v.length > opts.max) return fail(path, `length <= ${opts.max}`);
      return pass(v);
    });
  },

  number(opts: { min?: number; max?: number; integer?: boolean } = {}): Schema<number> {
    return make((v, path) => {
      if (typeof v !== 'number' || !Number.isFinite(v)) return fail(path, 'number');
      if (opts.integer && !Number.isInteger(v)) return fail(path, 'integer');
      if (opts.min !== undefined && v < opts.min) return fail(path, `>= ${opts.min}`);
      if (opts.max !== undefined && v > opts.max) return fail(path, `<= ${opts.max}`);
      return pass(v);
    });
  },

  boolean(): Schema<boolean> {
    return make((v, path) => (typeof v === 'boolean' ? pass(v) : fail(path, 'boolean')));
  },

  literal<const L extends string | number | boolean>(value: L): Schema<L> {
    return make((v, path) => (v === value ? pass(value) : fail(path, `literal ${String(value)}`)));
  },

  enumOf<const T extends readonly string[]>(values: T): Schema<T[number]> {
    return make((v, path) =>
      typeof v === 'string' && values.includes(v) ? pass(v) : fail(path, `one of ${values.join('|')}`),
    );
  },

  array<T>(item: Schema<T>, opts: { min?: number; max?: number } = {}): Schema<T[]> {
    return make((v, path) => {
      if (!Array.isArray(v)) return fail(path, 'array');
      if (opts.min !== undefined && v.length < opts.min) return fail(path, `length >= ${opts.min}`);
      if (opts.max !== undefined && v.length > opts.max) return fail(path, `length <= ${opts.max}`);
      const out: T[] = [];
      for (let i = 0; i < v.length; i++) {
        const r = item.parse(v[i], `${path}[${i}]`);
        if (!r.ok) return r;
        out.push(r.value);
      }
      return pass(out);
    });
  },

  nullable<T>(inner: Schema<T>): Schema<T | null> {
    return make((v, path) => (v === null ? pass(null) : inner.parse(v, path)));
  },

  /** Accepts `undefined`; inside `object()` the key may then be absent. */
  optional<T>(inner: Schema<T>): Schema<T | undefined> {
    return make((v, path) => (v === undefined ? pass(undefined) : inner.parse(v, path)));
  },

  /** Strict: unknown keys are an issue (`expected: 'no key'`) at the object's own path, never the key name. */
  object<Shape extends Record<string, Schema<unknown>>>(
    shape: Shape,
  ): Schema<{ [K in keyof Shape]: Infer<Shape[K]> }> {
    return make((v, path) => {
      if (typeof v !== 'object' || v === null || Array.isArray(v)) return fail(path, 'object');
      const input = v as Record<string, unknown>;
      for (const key of Object.keys(input)) {
        if (!Object.hasOwn(shape, key)) return fail(path, 'no key'); // WHY: review P1 - a key name is user/model text and must not reach logs
      }
      const out: Record<string, unknown> = {};
      for (const key of Object.keys(shape)) {
        const present = Object.hasOwn(input, key);
        const r = shape[key].parse(present ? input[key] : undefined, `${path}.${key}`);
        if (!r.ok) return r;
        if (present) out[key] = r.value;
      }
      return pass(out as { [K in keyof Shape]: Infer<Shape[K]> });
    });
  },
};

/** Parse `value` against `schema` from the root path `$`. */
export function parse<T>(schema: Schema<T>, value: unknown): ParseResult<T> {
  return schema.parse(value, '$');
}
