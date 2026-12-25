export type Niche = "parfum" | "patisserie";
export type Channel = "whatsapp" | "instagram";

export type DisplayStyle =
  | "minimal"
  | "index"
  | "editorial"
  | "galerie"
  | "rayons"
  | "legacy_rails"
  | "legacy_grid";

export type PaletteKey = "ambre" | "emeraude" | "terracotta" | "bordeaux" | "cobalt" | "prune";

export type DeliveryMethod = "hand_idf" | "mondial_relay" | "colissimo";

export interface Shop {
  id: string;
  ownerId?: string;
  isPublic?: boolean;
  name: string;
  slug: string;
  niche: Niche;
  bio: string;
  channel: Channel;
  contact_handle: string;
  display_style: DisplayStyle;
  palette: PaletteKey;
  custom_accent: string;
  inventory_enabled: boolean;
  low_stock_threshold: number;
  promo_code: string;
  promo_pct: number;
  free_shipping_at: number;
  mondial_relay_fee: number;
  colissimo_fee: number;
  hand_delivery_zone: string;
  show_nutrition: boolean;
  show_allergens?: boolean;
  show_note_icons?: boolean;
  trial_days_left?: number;
}

export interface Accord {
  name: string;
  color: string;
  weight: number;
}

export interface BatchOption {
  label: string;
  qty: number;
  price: number;
}

export interface ProductMetadata {
  decant_price?: number;
  accords?: Accord[];
  notes?: { top?: string[]; heart?: string[]; base?: string[] };
  batches?: BatchOption[];
  allergens?: string[];
  nutrition?: Record<string, string>;
}

export interface ProductMerchant {
  id: string;
  name: string;
  brand_or_tag: string;
  family: string;
  short_description: string;
  price: number;
  unit_label: string;
  price_per_100ml: number | null;
  stock: number;
  available: boolean;
  image_url: string;
  position: number;
  metadata_json: ProductMetadata;
}

export interface ProductPublic {
  id: string;
  name: string;
  brand_or_tag: string;
  family: string;
  short_description: string;
  price: number;
  unit_label: string;
  price_per_100ml: number | null;
  available: boolean;
  low_stock_remaining: number | null;
  sold_out: boolean;
  image_url: string;
  position: number;
  metadata_json: ProductMetadata;
}

export interface PublicShopPayload {
  shop: Shop;
  products: ProductPublic[];
}

export interface CartItem {
  key: string;
  product_id: string;
  name: string;
  variant: string;
  qty: number;
  unit_price: number;
  image_url: string;
}

export interface OrderRecord {
  id: string;
  customer_first_name?: string;
  customer_last_name?: string;
  customer_name: string;
  customer_postal_code?: string;
  customer_contact: string;
  delivery_method?: DeliveryMethod;
  delivery_label?: string;
  shipping_fee?: number;
  note: string;
  items_json: Array<{
    product_id: string;
    name: string;
    variant: string;
    qty: number;
    unit_price: number;
    line_total: number;
  }>;
  promo_code: string;
  discount_amount: number;
  total_amount: number;
  status: "pending" | "confirmed" | "cancelled";
  whatsapp_message: string;
  whatsapp_url: string;
  created_at: string;
}

export const DISPLAY_STYLES: Array<{ id: DisplayStyle; label: string; desc: string; badge?: string }> = [
  { id: "minimal", label: "Minimaliste", desc: "Grille épurée 3 colonnes, focus photo & prix" },
  { id: "index", label: "Index typographique", desc: "Liste éditoriale pure, sans boîtes d'images" },
  { id: "editorial", label: "Éditorial", desc: "En-tête centré, grand visuel d'ouverture & serif" },
  { id: "galerie", label: "Galerie carrée", desc: "Tuiles photo bord à bord, ultra visuel" },
  { id: "rayons", label: "Rayons horizontaux", desc: "Barres horizontales par famille / catégorie" },
  { id: "legacy_rails", label: "Legacy Rayons", desc: "Version classique avec bandeaux de catégories", badge: "Legacy" },
  { id: "legacy_grid", label: "Legacy Cartes", desc: "Cartes structurées avec bordures nettes", badge: "Legacy" },
];

export const PALETTES: Array<{ id: PaletteKey; label: string; swatch: string }> = [
  { id: "ambre", label: "Ambre", swatch: "#b8732a" },
  { id: "emeraude", label: "Émeraude", swatch: "#1f7a5a" },
  { id: "terracotta", label: "Terracotta", swatch: "#c45a3b" },
  { id: "bordeaux", label: "Bordeaux", swatch: "#8a273c" },
  { id: "cobalt", label: "Cobalt", swatch: "#2558a8" },
  { id: "prune", label: "Prune", swatch: "#6b3d7a" },
];
