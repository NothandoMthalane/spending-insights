// Liveness only: no dependencies are checked, so a slow data source can't
// make the container look dead.
export function GET() {
  return Response.json(
    { status: "ok" },
    { headers: { "Cache-Control": "no-store" } },
  );
}
