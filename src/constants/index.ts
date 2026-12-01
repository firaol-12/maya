export const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Shop", href: "/#shop" },
  { label: "Deals", href: "/#deals" },
  { label: "About", href: "/#about" },
  { label: "Contact", href: "/#contact" },
] as const;

export const PRODUCT_TYPES = [
  {
    label: "Glasses",
    value: "glasses",
    categories: [
      { label: "Sunglasses", value: "sunglasses" },
      { label: "Reading", value: "reading" },
      { label: "Blue-light", value: "bluelight" },
      { label: "Sport", value: "sport" },
      { label: "Round", value: "round" },
      { label: "Square", value: "square" },
      { label: "Aviator", value: "aviator" },
      { label: "Cat-eye", value: "cat-eye" },
    ],
  },
  {
    label: "Hats",
    value: "hat",
    categories: [
      { label: "Caps", value: "cap" },
      { label: "Fedoras", value: "fedora" },
      { label: "Beanies", value: "beanie" },
      { label: "Bucket", value: "bucket" },
    ],
  },
  {
    label: "Necklaces",
    value: "necklace",
    categories: [
      { label: "Pendants", value: "pendant" },
      { label: "Chains", value: "chain" },
      { label: "Chokers", value: "choker" },
    ],
  },
  {
    label: "Earrings",
    value: "earrings",
    categories: [
      { label: "Studs", value: "stud" },
      { label: "Hoops", value: "hoop" },
      { label: "Drops", value: "drop" },
    ],
  },
] as const;

export const PRODUCT_NOUN = {
  glasses: "frame",
  hat: "hat",
  necklace: "necklace",
  earrings: "pair of earrings",
} as const;

export const PRODUCT_FEATURES = {
  glasses: ["UV400 Protection", "Lightweight Frame", "Scratch-resistant Lenses", "Adjustable Nose Pads"],
  hat: ["Breathable Fabric", "Comfortable Fit", "Adjustable Sizing", "Easy to Style"],
  necklace: ["Hypoallergenic Materials", "Adjustable Length", "Secure Clasp", "Gift-ready Packaging"],
  earrings: ["Nickel Free", "Lightweight for All-day Wear", "Secure Closure", "Gift-ready Packaging"],
} as const;

export const PALETTES = [
  { value: "coral", label: "Coral red" },
  { value: "orange", label: "Sunset orange" },
  { value: "blue", label: "Maya blue" },
  { value: "violet", label: "Electric violet" },
] as const;
export const DEFAULT_PALETTE = "coral";
