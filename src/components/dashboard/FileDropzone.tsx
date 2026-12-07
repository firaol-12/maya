"use client";
import React, { useId, useRef, useState } from "react";
import { Trash2, Upload } from "lucide-react";
import { cn } from "@/lib/utils";

interface FileDropzoneProps {
  label: string;
  description: string;
  /** Shown under the drop area, for example "PNG, JPG or WebP, up to 5 MB". */
  hint: string;
  accept: string;
  required?: boolean;
  file: File | null;
  /** Shown instead of a file name when the product already has a saved file (edit mode). */
  existingLabel?: string;
  onSelect: (file: File) => void;
  onClear: () => void;
  error?: string;
  /** Preview shown once a file is selected. */
  preview?: React.ReactNode;
  icon: React.ReactNode;
  /** Shape of the drop area and preview. Use "square" to match how the file is shown to shoppers. */
  aspect?: "square" | "landscape";
}

function formatBytes(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.ceil(bytes / 1024)} KB`;
}

/** Click or drag-and-drop file picker with a preview slot. */
export function FileDropzone({
  label,
  description,
  hint,
  accept,
  required,
  file,
  existingLabel,
  onSelect,
  onClear,
  error,
  preview,
  icon,
  aspect = "landscape",
}: FileDropzoneProps): React.JSX.Element {
  const aspectClass = aspect === "square" ? "aspect-square" : "aspect-[4/3]";
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const pick = (files: FileList | null): void => {
    const first = files?.[0];
    if (first) onSelect(first);
    if (input.current) input.current.value = "";
  };

  return (
    <div className="flex h-full flex-col">
      <div className="mb-2 flex items-baseline justify-between gap-2">
        <label htmlFor={id} className="text-sm font-semibold">
          {label} {required ? <span className="text-brand-500">*</span> : <span className="font-normal text-neutral-400">(optional)</span>}
        </label>
      </div>
      <p className="mb-3 text-xs text-neutral-500">{description}</p>

      {(file || existingLabel) && preview ? (
        <div className={cn("mt-auto overflow-hidden rounded-2xl border-2 bg-brand-50", error ? "border-destructive" : "border-brand-100")}>
          <div className={cn("relative", aspectClass)}>{preview}</div>
          <div className="flex items-center justify-between gap-3 border-t border-brand-100 bg-card px-4 py-2.5">
            <p className="min-w-0 truncate text-sm">
              <span className="font-semibold">{file ? file.name : existingLabel}</span>
              {file && <span className="ml-2 text-xs text-neutral-500">{formatBytes(file.size)}</span>}
            </p>
            <div className="flex shrink-0 gap-2">
              <button
                type="button"
                onClick={() => input.current?.click()}
                className="rounded-full border-2 border-brand-500 px-3 py-1 text-xs font-semibold text-brand-500 hover:bg-brand-50"
              >
                Replace
              </button>
              <button
                type="button"
                onClick={onClear}
                aria-label={`Remove ${label.toLowerCase()}`}
                className="flex size-8 items-center justify-center rounded-full text-neutral-500 hover:bg-brand-50 hover:text-destructive"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          onDragOver={(e) => {
            e.preventDefault();
            setDragging(true);
          }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragging(false);
            pick(e.dataTransfer.files);
          }}
          className={cn(
            aspectClass,
            "mt-auto flex w-full flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed p-6 text-center transition-colors",
            dragging ? "border-brand-500 bg-brand-100" : "border-brand-200 bg-brand-50 hover:border-brand-500",
            error && "border-destructive",
          )}
        >
          <span className="flex size-14 items-center justify-center rounded-full bg-white text-brand-500 shadow-sm [&_svg]:size-6">
            {icon}
          </span>
          <span className="text-sm font-semibold text-brand-600">
            <Upload className="mr-1.5 inline size-4" aria-hidden="true" />
            Click to upload or drag a file here
          </span>
          <span className="text-xs text-neutral-500">{hint}</span>
        </button>
      )}

      <input
        ref={input}
        id={id}
        type="file"
        accept={accept}
        className="sr-only"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
        onChange={(e) => pick(e.target.files)}
      />
      {error && (
        <p id={`${id}-error`} className="mt-2 text-xs font-medium text-destructive">
          {error}
        </p>
      )}
    </div>
  );
}
