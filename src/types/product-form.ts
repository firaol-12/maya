export type ProductFormField =
  | "name"
  | "description"
  | "price"
  | "stock"
  | "type"
  | "category"
  | "image"
  | "model";

/** A seller's existing product, as loaded into the edit form. Numbers are strings, like the form fields. */
export interface EditableProduct {
  id: string;
  name: string;
  description: string;
  price: string;
  stock: string;
  type: string;
  category: string;
  imageUrl: string;
  modelUrl: string | null;
}

/** Result of the "Add product" server action. On success the action redirects instead of returning. */
export interface ProductFormState {
  status: "idle" | "error";
  message?: string;
  fieldErrors?: Partial<Record<ProductFormField, string>>;
}
