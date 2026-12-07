"use client";
import React, { useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { deleteProduct } from "@/app/dashboard/products/actions";
import { cn } from "@/lib/utils";

interface ProductRowActionsProps {
  productId: string;
  productName: string;
}

const ICON_BUTTON =
  "flex size-8 items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-brand-50 disabled:opacity-50";

/** Edit and Delete for one row of the seller's product table. Delete asks for confirmation first. */
export function ProductRowActions({ productId, productName }: ProductRowActionsProps): React.JSX.Element {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const remove = (): void => {
    setError(null);
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (!result.ok) {
        setError(result.error);
        setConfirming(false);
        return;
      }
      router.refresh();
    });
  };

  return (
    <div className="flex flex-col items-end gap-1">
      {confirming ? (
        <div className="flex items-center gap-1.5" role="group" aria-label={`Confirm deleting ${productName}`}>
          <span className="text-xs font-medium text-neutral-600">Delete?</span>
          <button
            type="button"
            onClick={remove}
            disabled={pending}
            className="rounded-full bg-destructive px-3 py-1 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:opacity-50"
          >
            {pending ? "Deleting…" : "Delete"}
          </button>
          <button
            type="button"
            onClick={() => setConfirming(false)}
            disabled={pending}
            className="rounded-full px-2.5 py-1 text-xs font-semibold text-neutral-500 hover:bg-neutral-100"
          >
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-center gap-1">
          <Link
            href={`/dashboard/products/${encodeURIComponent(productId)}/edit`}
            aria-label={`Edit ${productName}`}
            title="Edit"
            className={cn(ICON_BUTTON, "hover:text-brand-600")}
          >
            <Pencil className="size-4" aria-hidden="true" />
          </Link>
          <button
            type="button"
            onClick={() => {
              setError(null);
              setConfirming(true);
            }}
            aria-label={`Delete ${productName}`}
            title="Delete"
            className={cn(ICON_BUTTON, "hover:text-destructive")}
          >
            <Trash2 className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="max-w-56 text-right text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
