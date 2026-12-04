export type ProductFormField =
  | "name"
  | "description"
  | "price"
  | "stock"
  | "type"
  | "category"
  | "image"
  | "model";

/** Result of the "Add product" server action. On success the action redirects instead of returning. */
export interface ProductFormState {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<ProductFormField, string>>;
}
