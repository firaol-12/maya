import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import type { SessionUser, UserRole } from "@/types/auth";

export async function getSessionUser(): Promise<SessionUser | null> {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;
  const { id, name, email, image } = session.user;
  const role = (session.user as { role?: string }).role;
  return {
    id,
    name,
    email,
    image,
    role: role === "seller" ? "seller" : "shopper",
  };
}

/** Redirects to sign-in when signed out. Returns the user otherwise. */
export async function requireUser(): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) redirect("/sign-in");
  return user;
}

export function hasRole(user: SessionUser, role: UserRole): boolean {
  return user.role === role;
}

/** Seller-only pages. Signed-out users go to sign-in, shoppers go to the upgrade page. */
export async function requireSeller(): Promise<SessionUser> {
  const user = await requireUser();
  if (user.role !== "seller") redirect("/become-seller");
  return user;
}
