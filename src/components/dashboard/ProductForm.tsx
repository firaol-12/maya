"use client";
import React, { useActionState, useEffect, useMemo, useState, useTransition } from "react";
import dynamic from "next/dynamic";
import { ProductPhoto } from "@/components/ui/ProductPhoto";
import Link from "next/link";
import { Box, CircleAlert, CircleCheck, ImageUp } from "lucide-react";
import { createProduct } from "@/app/dashboard/products/new/actions";
import { discardUploads, updateProduct } from "@/app/dashboard/products/actions";
import { FileDropzone } from "@/components/dashboard/FileDropzone";
import { DashCard } from "@/components/dashboard/DashCard";
import { Button } from "@/components/ui/button";
import { MayaLoader } from "@/components/ui/MayaLoader";
import { PRODUCT_TYPES } from "@/constants";
import { IMAGE_UPLOAD, MODEL_UPLOAD, PRODUCT_FORM_LIMITS } from "@/constants/product-form";
import { UploadError, uploadFile } from "@/lib/blob-upload";
import { detectImageType } from "@/lib/file-signature";
import { validateProductFields } from "@/lib/product-form";
import { checkUpload } from "@/lib/upload-rules";
import type { FieldErrors, ProductFieldsInput } from "@/lib/product-form";
import { cn } from "@/lib/utils";
import type { Product, ProductCategory, ProductType } from "@/types/product";
import type { EditableProduct, ProductFormField, ProductFormState } from "@/types/product-form";

const ProductViewer3D = dynamic(() => import("@/components/product/ProductViewer3D"), {
  ssr: false,
  loading: () => <MayaLoader label="Loading 3D preview…" />,
});

/** What the try-on tracks for each type, shown on the type cards. */
const TYPE_HINTS: Record<ProductType, string> = {
  glasses: "Try-on follows the eyes",
  hat: "Try-on follows the head",
  necklace: "Try-on follows the neck",
  earrings: "Try-on follows the ears",
};

const INITIAL_STATE: ProductFormState = { status: "idle" };

const inputClass = (error?: string): string =>
  cn(
    "w-full rounded-xl border-2 bg-card px-4 py-2.5 text-sm outline-none transition-colors placeholder:text-neutral-400 focus:border-brand-500",
    error ? "border-destructive" : "border-brand-100",
  );

interface FieldProps {
  id: ProductFormField;
  label: string;
  error?: string;
  hint?: React.ReactNode;
  children: React.ReactNode;
}

function Field({ id, label, error, hint, children }: FieldProps): React.JSX.Element {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label} <span className="text-brand-500">*</span>
      </label>
      {children}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-xs font-medium text-destructive">{error}</p>
      ) : (
        hint && <p className="mt-1.5 text-xs text-neutral-500">{hint}</p>
      )}
    </div>
  );
}

/** Object URL for a selected file, revoked when the file changes or the form unmounts. */
function useObjectUrl(file: File | null): string | null {
  const url = useMemo(() => (file ? URL.createObjectURL(file) : null), [file]);
  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);
  return url;
}

interface ProductFormProps {
  /** Signed-in seller. Uploads are stored in this seller's own folder. */
  sellerId: string;
  /** When set, the form edits this product instead of creating a new one. */
  product?: EditableProduct;
}

/** Seller form to add or edit a catalog product: details, product type and style, catalog photo and 3D model. */
export function ProductForm({ sellerId, product }: ProductFormProps): React.JSX.Element {
  const isEdit = Boolean(product);
  const [state, formAction] = useActionState(isEdit ? updateProduct : createProduct, INITIAL_STATE);
  const [pending, startTransition] = useTransition();
  const [fields, setFields] = useState<ProductFieldsInput>({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price ?? "",
    stock: product?.stock ?? "",
    type: product?.type ?? "",
    category: product?.category ?? "",
  });
  const [image, setImage] = useState<File | null>(null);
  const [model, setModel] = useState<File | null>(null);
  /** Files already saved on the product (edit mode). Cleared when the seller removes or replaces them. */
  const [existingImage, setExistingImage] = useState<string | null>(product?.imageUrl || null);
  const [existingModel, setExistingModel] = useState<string | null>(product?.modelUrl ?? null);
  const [checkingModel, setCheckingModel] = useState(false);
  const [clientErrors, setClientErrors] = useState<FieldErrors>({});
  const [submitted, setSubmitted] = useState(false);
  /** Label shown while files go to storage, for example "Uploading 3D model… 40%". */
  const [uploadLabel, setUploadLabel] = useState<string | null>(null);

  const newImageUrl = useObjectUrl(image);
  const newModelUrl = useObjectUrl(model);
  const imageUrl = newImageUrl ?? existingImage;
  const modelUrl = newModelUrl ?? existingModel;
  const typeInfo = PRODUCT_TYPES.find((t) => t.value === fields.type);

  // Field errors appear after the first submit (file errors right away). Live checks take priority over
  // the last server response; server-only errors stay until the next submit.
  const visibleErrors: FieldErrors = submitted ? { ...(state.fieldErrors ?? {}), ...clientErrors } : clientErrors;

  const setField = (key: keyof ProductFieldsInput, value: string): void => {
    setFields((f) => ({ ...f, [key]: value, ...(key === "type" ? { category: "" } : {}) }));
    if (submitted) {
      const next = { ...fields, [key]: value, ...(key === "type" ? { category: "" } : {}) };
      const { errors: fieldErrors } = validateProductFields(next);
      setClientErrors((e) => ({
        image: e.image,
        model: e.model,
        ...fieldErrors,
      }));
    }
  };

  // Files are checked as soon as they are picked, so a file that is too big or the wrong type is never uploaded.
  const selectImage = async (file: File): Promise<void> => {
    let error = checkUpload("image", file);
    if (!error) {
      const head = new Uint8Array(await file.slice(0, 12).arrayBuffer());
      if (!detectImageType(head)) error = IMAGE_UPLOAD.typeError;
    }
    setClientErrors((e) => ({ ...e, image: error ?? undefined }));
    setImage(error ? null : file);
  };

  const selectModel = async (file: File): Promise<void> => {
    const error = checkUpload("model", file);
    if (error) {
      setClientErrors((e) => ({ ...e, model: error }));
      setModel(null);
      return;
    }
    setCheckingModel(true);
    // Parse the whole file now, so a broken model never reaches the 3D preview or the catalog.
    const { validateModel } = await import("@/lib/three/validate-glb");
    const result = await validateModel(file);
    setCheckingModel(false);
    setClientErrors((e) => ({ ...e, model: result.ok ? undefined : result.error }));
    setModel(result.ok ? file : null);
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>): Promise<void> => {
    e.preventDefault();
    setSubmitted(true);
    const { errors: fieldErrors } = validateProductFields(fields);
    const next: FieldErrors = { ...fieldErrors, model: clientErrors.model };
    if (!image && !existingImage) next.image = clientErrors.image ?? "Add a product photo.";
    setClientErrors(next);
    if (Object.values(next).some(Boolean)) {
      // Move focus to the first invalid field (for radio groups and dropzones, their first input).
      const target = document.querySelector<HTMLElement>("[aria-invalid='true']");
      const focusable = target?.matches("input, textarea") ? target : target?.querySelector<HTMLElement>("input");
      focusable?.focus();
      target?.scrollIntoView({ behavior: "smooth", block: "center" });
      return;
    }
    // Files go from the browser straight to Vercel Blob; only their URLs are sent to the server action.
    // Unchanged files (edit mode) keep their current URL and are not uploaded again.
    const uploaded: string[] = [];
    const data = new FormData();
    Object.entries(fields).forEach(([k, v]) => data.set(k, v));
    if (product) data.set("productId", product.id);
    data.set("imageUrl", existingImage ?? "");
    data.set("modelUrl", existingModel ?? "");
    try {
      if (image) {
        setUploadLabel("Uploading photo…");
        const imageBlobUrl = await uploadFile("image", image, sellerId, (pct) => setUploadLabel(`Uploading photo… ${Math.round(pct)}%`));
        uploaded.push(imageBlobUrl);
        data.set("imageUrl", imageBlobUrl);
      }
      if (model) {
        setUploadLabel("Uploading 3D model…");
        const modelBlobUrl = await uploadFile("model", model, sellerId, (pct) => setUploadLabel(`Uploading 3D model… ${Math.round(pct)}%`));
        uploaded.push(modelBlobUrl);
        data.set("modelUrl", modelBlobUrl);
      }
    } catch (error: unknown) {
      const message = error instanceof UploadError ? error.message : "The upload failed. Please try again.";
      const field = image && uploaded.length === 0 ? "image" : "model";
      setClientErrors((prev) => ({ ...prev, [field]: message }));
      // Don't leave a half-finished upload in storage.
      if (uploaded.length > 0) void discardUploads(uploaded);
      return;
    } finally {
      setUploadLabel(null);
    }
    // The server checks the files again and deletes them itself if the product is not saved.
    // Submitting by hand (not via the form `action` prop) keeps the selected files if the server rejects them.
    startTransition(() => formAction(data));
  };

  const previewProduct: Product | null = useMemo(
    () =>
      modelUrl && typeInfo
        ? {
            id: "preview",
            slug: "preview",
            name: fields.name || "New product",
            description: "",
            price: Number(fields.price) || 0,
            type: typeInfo.value,
            category: (fields.category || typeInfo.categories[0].value) as ProductCategory,
            image_url: "",
            model_url: modelUrl,
            created_at: "",
          }
        : null,
    [modelUrl, typeInfo, fields.name, fields.price, fields.category],
  );

  const { name: nameLimit, description: descLimit } = PRODUCT_FORM_LIMITS;

  return (
    <form onSubmit={(e) => void handleSubmit(e)} noValidate className="relative">
      {state.status === "error" && state.message && (
        <div role="alert" className="mb-6 flex items-start gap-3 rounded-2xl border-2 border-destructive/30 bg-card px-4 py-3 text-sm">
          <CircleAlert className="mt-0.5 size-4 shrink-0 text-destructive" aria-hidden="true" />
          {state.message}
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="flex flex-col gap-6">
          <DashCard title="Product details" description="The basics shoppers read on the product page.">
            <div className="grid gap-5">
              <Field id="name" label="Product name" error={visibleErrors.name} hint={`${fields.name.trim().length}/${nameLimit.max} characters`}>
                <input
                  id="name"
                  value={fields.name}
                  maxLength={nameLimit.max}
                  onChange={(e) => setField("name", e.target.value)}
                  placeholder="For example: Luna Hoops"
                  aria-invalid={Boolean(visibleErrors.name)}
                  aria-describedby={visibleErrors.name ? "name-error" : undefined}
                  className={inputClass(visibleErrors.name)}
                />
              </Field>
              <Field
                id="description"
                label="Description"
                error={visibleErrors.description}
                hint={`${fields.description.trim().length}/${descLimit.max} characters. Mention material, size and fit.`}
              >
                <textarea
                  id="description"
                  rows={4}
                  value={fields.description}
                  maxLength={descLimit.max}
                  onChange={(e) => setField("description", e.target.value)}
                  placeholder="Lightweight gold-tone hoops with a secure click-top closure."
                  aria-invalid={Boolean(visibleErrors.description)}
                  aria-describedby={visibleErrors.description ? "description-error" : undefined}
                  className={cn(inputClass(visibleErrors.description), "resize-y")}
                />
              </Field>
              <div className="grid gap-5 sm:grid-cols-2">
                <Field id="price" label="Price (USD)" error={visibleErrors.price}>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-sm text-neutral-500">$</span>
                    <input
                      id="price"
                      inputMode="decimal"
                      value={fields.price}
                      onChange={(e) => setField("price", e.target.value)}
                      placeholder="49.99"
                      aria-invalid={Boolean(visibleErrors.price)}
                      aria-describedby={visibleErrors.price ? "price-error" : undefined}
                      className={cn(inputClass(visibleErrors.price), "pl-8")}
                    />
                  </div>
                </Field>
                <Field id="stock" label="Units in stock" error={visibleErrors.stock}>
                  <input
                    id="stock"
                    inputMode="numeric"
                    value={fields.stock}
                    onChange={(e) => setField("stock", e.target.value)}
                    placeholder="25"
                    aria-invalid={Boolean(visibleErrors.stock)}
                    aria-describedby={visibleErrors.stock ? "stock-error" : undefined}
                    className={inputClass(visibleErrors.stock)}
                  />
                </Field>
              </div>
            </div>
          </DashCard>

          <DashCard title="What is this product?" description="Sets where the virtual try-on places it and where it appears in the shop.">
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">
                Product type <span className="text-brand-500">*</span>
              </legend>
              <div
                role="radiogroup"
                aria-label="Product type"
                aria-invalid={Boolean(visibleErrors.type)}
                aria-describedby={visibleErrors.type ? "type-error" : undefined}
                className="grid grid-cols-2 gap-3 lg:grid-cols-4"
              >
                {PRODUCT_TYPES.map((t) => {
                  const active = fields.type === t.value;
                  return (
                    <label
                      key={t.value}
                      className={cn(
                        "flex cursor-pointer flex-col gap-1 rounded-2xl border-2 p-4 transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                        active ? "border-brand-500 bg-brand-50" : "border-brand-100 hover:border-brand-300",
                        visibleErrors.type && "border-destructive",
                      )}
                    >
                      <input
                        type="radio"
                        name="type"
                        value={t.value}
                        checked={active}
                        onChange={() => setField("type", t.value)}
                        className="sr-only"
                      />
                      <span className="flex items-center justify-between text-sm font-bold">
                        {t.label}
                        {active && <CircleCheck className="size-4 text-brand-500" aria-hidden="true" />}
                      </span>
                      <span className="text-xs text-neutral-500">{TYPE_HINTS[t.value]}</span>
                    </label>
                  );
                })}
              </div>
              {visibleErrors.type && <p id="type-error" className="mt-2 text-xs font-medium text-destructive">{visibleErrors.type}</p>}
            </fieldset>

            {typeInfo && (
              <fieldset className="mt-5">
                <legend className="mb-2 text-sm font-semibold">
                  {typeInfo.label} style <span className="text-brand-500">*</span>
                </legend>
                <div
                  role="radiogroup"
                  aria-label={`${typeInfo.label} style`}
                  aria-invalid={Boolean(visibleErrors.category)}
                  aria-describedby={visibleErrors.category ? "category-error" : undefined}
                  className="flex flex-wrap gap-2"
                >
                  {typeInfo.categories.map((c) => {
                    const active = fields.category === c.value;
                    return (
                      <label
                        key={c.value}
                        className={cn(
                          "cursor-pointer rounded-full border-2 px-4 py-1.5 text-sm font-semibold transition-colors has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-ring/50",
                          active ? "border-brand-500 bg-brand-500 text-white" : "border-brand-200 text-brand-600 hover:border-brand-500",
                          visibleErrors.category && !active && "border-destructive",
                        )}
                      >
                        <input
                          type="radio"
                          name="category"
                          value={c.value}
                          checked={active}
                          onChange={() => setField("category", c.value)}
                          className="sr-only"
                        />
                        {c.label}
                      </label>
                    );
                  })}
                </div>
                {visibleErrors.category && <p id="category-error" className="mt-2 text-xs font-medium text-destructive">{visibleErrors.category}</p>}
              </fieldset>
            )}
          </DashCard>

          <DashCard title="Photo and 3D model" description="The photo is the first thing shoppers see. The 3D model powers the 3D viewer and the try-on.">
            <div className="grid gap-6 md:grid-cols-2">
              <FileDropzone
                label="Catalog photo"
                description="Shown as a square on every shop card. Any size works: small photos are zoomed and other shapes are cropped to fill the square, as previewed here."
                hint={IMAGE_UPLOAD.label}
                accept={IMAGE_UPLOAD.accept}
                required
                file={image}
                existingLabel={existingImage ? "Current photo" : undefined}
                onSelect={(f) => void selectImage(f)}
                onClear={() => {
                  setImage(null);
                  setExistingImage(null);
                  setClientErrors((e) => ({ ...e, image: undefined }));
                }}
                error={visibleErrors.image}
                icon={<ImageUp />}
                aspect="square"
                preview={
                  imageUrl && (
                    <div className="absolute inset-0 bg-brand-400">
                      <ProductPhoto src={imageUrl} alt="Catalog photo preview" sizes="400px" unoptimized />
                    </div>
                  )
                }
              />
              <div className="relative h-full">
                <FileDropzone
                  label="3D model"
                  description={
                    typeInfo
                      ? `Used for the 3D viewer and the try-on. Without one, a built-in ${typeInfo.label.toLowerCase()} placeholder is shown.`
                      : "Used for the 3D viewer and the try-on. Without one, a built-in placeholder is shown."
                  }
                  hint={MODEL_UPLOAD.label}
                  accept={MODEL_UPLOAD.accept}
                  file={model}
                  existingLabel={existingModel ? "Current 3D model" : undefined}
                  onSelect={(f) => void selectModel(f)}
                  onClear={() => {
                    setModel(null);
                    setExistingModel(null);
                    setClientErrors((e) => ({ ...e, model: undefined }));
                  }}
                  error={visibleErrors.model}
                  icon={<Box />}
                  aspect="square"
                  preview={
                    previewProduct ? (
                      <div className="absolute inset-0 cursor-grab active:cursor-grabbing">
                        <ProductViewer3D product={previewProduct} variant="full" autoRotate />
                      </div>
                    ) : (
                      <p className="flex h-full items-center justify-center p-6 text-center text-sm text-neutral-500">
                        Choose a product type to preview the model.
                      </p>
                    )
                  }
                />
                {checkingModel && <MayaLoader label="Checking 3D model…" className="rounded-2xl" />}
              </div>
            </div>
            {typeInfo?.value === "earrings" && (
              <p className="mt-4 rounded-xl bg-brand-50 px-4 py-2.5 text-xs text-brand-700">
                Upload a model of <strong>one</strong> earring. The try-on places a copy at each ear.
              </p>
            )}
          </DashCard>
        </div>

        <aside className="xl:sticky xl:top-24 xl:self-start">
          <DashCard title="Shop card preview" description="How shoppers first see this product.">
            <article className="overflow-hidden rounded-[1.25rem] border border-border bg-card">
              <div className="relative aspect-square bg-brand-400">
                {imageUrl ? (
                  <ProductPhoto src={imageUrl} alt="" sizes="320px" unoptimized />
                ) : (
                  <span className="flex h-full items-center justify-center text-sm font-semibold text-white/80">Your photo here</span>
                )}
                <span className="absolute right-3 top-3 rounded-full bg-white px-2.5 py-0.5 text-xs font-semibold text-brand-600 shadow-sm">
                  Try On
                </span>
              </div>
              <div className="flex flex-col gap-1 p-4">
                <p className="line-clamp-2 text-sm font-semibold">{fields.name.trim() || "Product name"}</p>
                <p className="text-base font-bold text-brand-500">
                  ${Number.isFinite(Number(fields.price)) && fields.price ? Number(fields.price).toFixed(2) : "0.00"}
                </p>
              </div>
            </article>
          </DashCard>
        </aside>
      </div>

      <div className="sticky bottom-0 z-10 -mx-4 mt-6 flex items-center justify-end gap-3 border-t border-border bg-background/95 px-4 py-4 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Button asChild variant="outline">
          <Link href="/dashboard/products">Cancel</Link>
        </Button>
        <Button type="submit" disabled={pending || checkingModel || uploadLabel !== null}>
          {uploadLabel ? "Uploading…" : pending ? (isEdit ? "Saving…" : "Publishing…") : isEdit ? "Save changes" : "Publish product"}
        </Button>
      </div>

      {(uploadLabel || pending) && <MayaLoader variant="fullscreen" label={uploadLabel ?? (isEdit ? "Saving your changes…" : "Publishing your product…")} />}
    </form>
  );
}
