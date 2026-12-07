import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { APIError } from "better-auth/api";
import { db } from "@/lib/db";

const USER_ROLES = ["shopper", "seller"] as const;

function socialProvider(
  id: string | undefined,
  secret: string | undefined,
): { clientId: string; clientSecret: string } | undefined {
  return id && secret ? { clientId: id, clientSecret: secret } : undefined;
}

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL,
  secret: process.env.BETTER_AUTH_SECRET,
  database: prismaAdapter(db, { provider: "postgresql" }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
  },
  socialProviders: {
    google: socialProvider(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET,
    ),
    github: socialProvider(
      process.env.GITHUB_CLIENT_ID,
      process.env.GITHUB_CLIENT_SECRET,
    ),
  },
  account: {
    // Signing in with Google or GitHub joins an existing account with the same email.
    // Maya doesn't verify emails yet, so the local email is not required to be verified.
    // Trade-off: someone who registers first with another person's email keeps password access
    // after that person links Google/GitHub. Add email verification before real customers use this.
    accountLinking: {
      enabled: true,
      trustedProviders: ["google", "github"],
      requireLocalEmailVerified: false,
    },
  },
  user: {
    additionalFields: {
      // Chosen at email sign-up; social sign-ups default to "shopper".
      role: {
        type: "string",
        required: false,
        defaultValue: "shopper",
        input: true,
      },
    },
  },
  databaseHooks: {
    user: {
      create: {
        before: async (user) => {
          const role = (user as { role?: unknown }).role ?? "shopper";
          if (!USER_ROLES.includes(role as (typeof USER_ROLES)[number])) {
            throw new APIError("BAD_REQUEST", { message: "Invalid role" });
          }
          return { data: { ...user, role } };
        },
      },
    },
  },
  // nextCookies must be the last plugin
  plugins: [nextCookies()],
});
