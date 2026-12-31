import { app } from "@/config/app";
import { exportAccount } from "@/server/dal/account";
import { getCurrentUser } from "@/server/dal/session";

export async function GET() {
  if (!(await getCurrentUser())) return new Response(null, { status: 401 });
  const exportedAt = new Date().toISOString();
  const body = JSON.stringify({ exportedAt, ...(await exportAccount()) }, null, 2);
  return new Response(body, {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${app.name}-${exportedAt.slice(0, 10)}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
