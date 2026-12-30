/* api/ping — the health check of the server functions (docs/plan.md section 2).
   Lives outside src/ on purpose: it imports no feature, no page, no entity. */

export default function handler(
  _request: unknown,
  response: { status(code: number): { json(body: unknown): void } },
): void {
  response.status(200).json({ ok: true });
}
