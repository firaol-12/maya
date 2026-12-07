"use client";
import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { LayoutDashboard, LogOut, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { authClient } from "@/lib/auth-client";

/** Navbar account control: a "Sign in" button when signed out, a user icon with an account menu when signed in. */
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

  const { name, email } = session.user;
  const isSeller = session.user.role === "seller";

  const signOut = async (): Promise<void> => {
    await authClient.signOut();
    router.push("/");
    router.refresh();
  };

  return (
    <div className="ml-1 flex items-center gap-1 sm:gap-2">
      {isSeller && (
        <Button asChild variant="ghost" size="sm" className="hidden sm:inline-flex">
          <Link href="/dashboard">Dashboard</Link>
        </Button>
      )}
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            aria-label={`Account menu for ${name}`}
            title={name}
            className="flex size-9 items-center justify-center rounded-full bg-brand-50 text-brand-500 ring-2 ring-brand-200 transition-colors hover:bg-brand-100 focus-visible:outline-none focus-visible:ring-brand-500 data-[state=open]:bg-brand-100"
          >
            <UserRound className="size-5" aria-hidden="true" />
          </button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-56">
          <DropdownMenuLabel className="flex flex-col gap-0.5 font-normal">
            <span className="truncate text-sm font-semibold text-foreground">{name}</span>
            <span className="truncate text-xs">{email}</span>
          </DropdownMenuLabel>
          <div role="separator" className="my-1 h-px bg-border" />
          {isSeller && (
            <DropdownMenuItem asChild className="cursor-pointer">
              <Link href="/dashboard">
                <LayoutDashboard className="size-4" aria-hidden="true" />
                Dashboard
              </Link>
            </DropdownMenuItem>
          )}
          <DropdownMenuItem onSelect={() => void signOut()} className="cursor-pointer text-destructive focus:text-destructive">
            <LogOut className="size-4" aria-hidden="true" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
