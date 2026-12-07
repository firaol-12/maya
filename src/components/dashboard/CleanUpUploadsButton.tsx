"use client";
import React, { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { cleanUpUnusedUploads } from "@/app/dashboard/products/actions";
import { Button } from "@/components/ui/button";

/** Deletes the seller's uploaded photos and models that no product uses, so storage doesn't fill up. */
export function CleanUpUploadsButton(): React.JSX.Element {
  const [pending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const run = (): void => {
    setMessage(null);
    startTransition(async () => {
      const result = await cleanUpUnusedUploads();
      if (!result.ok) setMessage(result.error);
      else if (result.deleted === 0) setMessage("No unused files to remove.");
      else setMessage(`Removed ${result.deleted} unused ${result.deleted === 1 ? "file" : "files"}.`);
    });
  };

  return (
    <div className="flex items-center gap-3">
      <span role="status" aria-live="polite" className="text-xs text-neutral-500">
        {message}
      </span>
      <Button
        type="button"
        variant="outline"
        onClick={run}
        disabled={pending}
        title="Delete uploaded photos and 3D models that are not used by any product"
      >
        <Trash2 />
        {pending ? "Removing…" : "Remove unused files"}
      </Button>
    </div>
  );
}
