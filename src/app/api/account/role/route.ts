import { NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

// Lets a signed-in user switch between shopper and seller.
// Needed for social sign-ups, which always start as "shopper".
export async function POST(request: Request): Promise<NextResponse> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const body: unknown = await request.json().catch(() => null);
  const role =
    typeof body === "object" && body !== null
      ? (body as { role?: unknown }).role
      : undefined;
  if (role !== "shopper" && role !== "seller") {
    return NextResponse.json({ error: "Invalid role" }, { status: 400 });
  }
  await db.user.update({ where: { id: session.user.id }, data: { role } });
  return NextResponse.json({ role });
}
