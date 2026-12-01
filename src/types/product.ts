export type ProductType = "glasses" | "hat" | "necklace" | "earrings";

export type GlassesCategory =
  | "sunglasses"
  | "reading"
  | "bluelight"
  | "sport"
  | "round"
  | "square"
  | "aviator"
  | "cat-eye";

export type HatCategory = "cap" | "fedora" | "beanie" | "bucket";
export type NecklaceCategory = "pendant" | "chain" | "choker";
export type EarringsCategory = "stud" | "hoop" | "drop";

export type ProductCategory =
  | GlassesCategory
  | HatCategory
  | NecklaceCategory
  | EarringsCategory;

export interface Product {
  id: string;
  slug: string;
  name: string;
  description: string;
  price: number;
  type: ProductType;
  category: ProductCategory;
  image_url: string;
  model_url: string | null;
  created_at: string;
}
