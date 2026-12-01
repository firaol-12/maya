"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export function BecomeSellerButton(): React.JSX.Element {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick(): Promise<void> {
    setLoading(true);
    setError(null);
    const res = await fetch("/api/account/role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role: "seller" }),
    });
    setLoading(false);
    if (!res.ok) {
      setError("Could not update your account. Try again.");
      return;
    }
    router.push("/dashboard");
    router.refresh();
  }

  return (
    <div>
      <Button onClick={onClick} disabled={loading}>
        {loading ? "Switching..." : "Switch to a seller account"}
      </Button>
      {error && <p role="alert" className="mt-2 text-sm text-destructive">{error}</p>}
    </div>
  );
}
