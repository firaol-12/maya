"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { authClient } from "@/lib/auth-client";

export function UserMenu(): React.JSX.Element | null {
  const router = useRouter();
  const { data: session, isPending } = authClient.useSession();

  if (isPending) return null;

  if (!session) {
    return (
      <Button asChild size="sm" className="ml-1">
        <Link href="/sign-in">Sign in</Link>
      </Button>
    );
  }

  const isSeller = session.user.role === "seller";

  return (
    <div className="flex items-center gap-1 sm:gap-2 ml-1">
      {isSeller && (
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      )}
      <span className="hidden lg:block text-sm font-medium max-w-[8rem] truncate">
        {session.user.name}
      </span>
      <Button
        variant="outline"
        size="sm"
        onClick={async () => {
          await authClient.signOut();
          router.push("/");
          router.refresh();
        }}
      >
        Sign out
      </Button>
    </div>
  );
}
