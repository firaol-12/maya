import type { Product } from "@/types/product";

export const MOCK_PRODUCTS: Product[] = [
  {
    id: "1",
    slug: "azure-aviator",
    name: "Azure Aviator",
    description:
      "Classic aviator frames with a modern blue tint. Lightweight titanium construction with UV400 protection. Perfect for sunny days and casual outings.",
    price: 89.99,
    type: "glasses",
    category: "aviator",
    image_url: "/images/glasses-sunglasses-1.svg",
    model_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "2",
    slug: "circle-classic",
    name: "Circle Classic",
    description:
      "Timeless round frames inspired by mid-century fashion. Ultra-thin stainless steel rims with anti-reflective coating. Available in prescription.",
    price: 74.99,
    type: "glasses",
    category: "round",
    image_url: "/images/glasses-round-1.svg",
    model_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "3",
    slug: "metro-square",
    name: "Metro Square",
    description:
      "Bold square frames for the modern professional. Acetate construction with spring hinges for all-day comfort. Blue-light filtering lenses included.",
    price: 99.99,
    type: "glasses",
    category: "square",
    image_url: "/images/glasses-square-1.svg",
    model_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "4",
    slug: "diva-cat-eye",
    name: "Diva Cat-Eye",
    description:
      "Statement cat-eye frames that command attention. Handcrafted acetate with subtle tortoiseshell details and scratch-resistant lenses.",
    price: 119.99,
    type: "glasses",
    category: "cat-eye",
    image_url: "/images/glasses-cateye-1.svg",
    model_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "5",
    slug: "sprint-sport",
    name: "Sprint Sport",
    description:
      "Wraparound sport frames designed for active lifestyles. Rubberized grip temples, polarized lenses, and impact-resistant polycarbonate.",
    price: 129.99,
    type: "glasses",
    category: "sport",
    image_url: "/images/glasses-sport-1.svg",
    model_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "6",
    slug: "focus-bluelight",
    name: "Focus Blue-Light",
    description:
      "Screen-ready frames with blue-light filtering lenses. Lightweight TR90 frame, anti-glare coating, and a slim profile that works for 10+ hour sessions.",
    price: 109.99,
    type: "glasses",
    category: "bluelight",
    image_url: "/images/glasses-bluelight-1.svg",
    model_url: null,
    created_at: new Date().toISOString(),
  },
  {
    id: "7", slug: "skyline-cap", name: "Skyline Cap",
    description: "Six-panel cotton cap with a curved brim and an adjustable strap. Soft, breathable and easy to wear every day.",
    price: 29.99, type: "hat", category: "cap", image_url: "/images/hat-cap-1.svg", model_url: null, created_at: new Date().toISOString(),
  },
  {
    id: "8", slug: "maple-fedora", name: "Maple Fedora",
    description: "Structured wool-felt fedora with a grosgrain band and a wide brim. Dresses up any outfit.",
    price: 54.99, type: "hat", category: "fedora", image_url: "/images/hat-fedora-1.svg", model_url: null, created_at: new Date().toISOString(),
  },
  {
    id: "9", slug: "halo-pendant", name: "Halo Pendant",
    description: "Sterling silver pendant on a fine 45 cm chain with a polished ring charm. Hypoallergenic and light enough for daily wear.",
    price: 64.99, type: "necklace", category: "pendant", image_url: "/images/necklace-pendant-1.svg", model_url: null, created_at: new Date().toISOString(),
  },
  {
    id: "10", slug: "velvet-choker", name: "Velvet Choker",
    description: "Soft velvet choker with an adjustable clasp and a small gold-tone charm. Sits close to the neck.",
    price: 39.99, type: "necklace", category: "choker", image_url: "/images/necklace-choker-1.svg", model_url: null, created_at: new Date().toISOString(),
  },
  {
    id: "11", slug: "luna-hoops", name: "Luna Hoops",
    description: "Medium hoop earrings in gold-plated stainless steel with a secure click-top closure. Nickel free.",
    price: 34.99, type: "earrings", category: "hoop", image_url: "/images/earrings-hoop-1.svg", model_url: null, created_at: new Date().toISOString(),
  },
  {
    id: "12", slug: "dewdrop-earrings", name: "Dewdrop Earrings",
    description: "Teardrop earrings with a polished stone on a slim post. Lightweight, so they stay comfortable all day.",
    price: 44.99, type: "earrings", category: "drop", image_url: "/images/earrings-drop-1.svg", model_url: null, created_at: new Date().toISOString(),
  },
];
