import type { Niche, ProductMerchant, ProductPublic, PublicShopPayload, Shop } from "./types";

interface DemoShopEntry {
  shop: Shop;
  products: ProductMerchant[];
}

const DEMO_SHOPS: Record<string, DemoShopEntry> = {
  "atelier-sillage": {
    shop: {
      id: "atelier-sillage",
      name: "Atelier Sillage",
      slug: "atelier-sillage",
      niche: "parfum",
      bio: "Parfums de niche & décants 10 ml expédiés sous 24h. Commande directe sur WhatsApp, remise en main propre IDF ou livraison suivie.",
      channel: "whatsapp",
      contact_handle: "+33612345678",
      display_style: "minimal",
      palette: "ambre",
      custom_accent: "",
      inventory_enabled: true,
      low_stock_threshold: 3,
      promo_code: "SILLAGE10",
      promo_pct: 10,
      free_shipping_at: 180,
      mondial_relay_fee: 3.99,
      colissimo_fee: 6.9,
      hand_delivery_zone: "Île-de-France (Paris & proche banlieue)",
      show_nutrition: false,
      trial_days_left: 14,
    },
    products: [
      {
        id: "demo-p1",
        name: "Naxos",
        brand_or_tag: "Xerjoff",
        family: "Ambré",
        short_description: "Miel doré, lavande fraîche et feuille de tabac vanillée. Sillage solaire et enveloppant.",
        price: 215,
        unit_label: "100 ml",
        price_per_100ml: 215,
        stock: 6,
        available: true,
        image_url: "/uploads/studio/perfume_amber.jpg",
        position: 1,
        metadata_json: {
          decant_price: 24,
          accords: [
            { name: "Miel", color: "#d99b26", weight: 95 },
            { name: "Lavande", color: "#7c6bb8", weight: 82 },
            { name: "Tabac", color: "#8b5a2b", weight: 78 },
            { name: "Vanille", color: "#e6c36a", weight: 72 },
          ],
          notes: {
            top: ["Bergamote", "Citron", "Lavande"],
            heart: ["Miel", "Cannelle", "Jasmin Sambac"],
            base: ["Feuille de tabac", "Fève tonka", "Vanille"],
          },
        },
      },
      {
        id: "demo-p2",
        name: "Ani",
        brand_or_tag: "Nishane",
        family: "Ambré",
        short_description: "Vanille boisée et gingembre épicé sur fond de benjoin. Extrait haute tenue.",
        price: 185,
        unit_label: "50 ml",
        price_per_100ml: 370,
        stock: 2,
        available: true,
        image_url: "/uploads/studio/perfume_amber.jpg",
        position: 2,
        metadata_json: {
          decant_price: 26,
          accords: [
            { name: "Vanille", color: "#e6c36a", weight: 96 },
            { name: "Épicé frais", color: "#c96f32", weight: 80 },
            { name: "Boisé", color: "#8b6343", weight: 68 },
          ],
          notes: {
            top: ["Gingembre", "Bergamote", "Poivre rose"],
            heart: ["Cardamome", "Cassis", "Rose de Turquie"],
            base: ["Vanille", "Benjoin", "Santal", "Cèdre"],
          },
        },
      },
      {
        id: "demo-p3",
        name: "Gris Charnel Extrait",
        brand_or_tag: "BDK Parfums",
        family: "Boisé",
        short_description: "Figue noire, thé noir, cardamome et santal crémeux. Élégance parisienne nocturne.",
        price: 230,
        unit_label: "100 ml",
        price_per_100ml: 230,
        stock: 3,
        available: true,
        image_url: "/uploads/studio/perfume_burgundy.jpg",
        position: 3,
        metadata_json: {
          decant_price: 25,
          accords: [
            { name: "Boisé", color: "#7b553a", weight: 90 },
            { name: "Épicé chaud", color: "#9b3d3d", weight: 84 },
            { name: "Poudré", color: "#a88fa8", weight: 70 },
          ],
          notes: {
            top: ["Cardamome", "Thé noir", "Figue"],
            heart: ["Iris", "Ciste", "Vétiver Bourbon"],
            base: ["Santal", "Vanille de Madagascar", "Fève tonka"],
          },
        },
      },
      {
        id: "demo-p4",
        name: "Bois Impérial",
        brand_or_tag: "Essential Parfums",
        family: "Boisé",
        short_description: "Basilic thaï, poivre de Timut et akigalawood lumineux. Frais, moderne et addictif.",
        price: 88,
        unit_label: "100 ml",
        price_per_100ml: 88,
        stock: 11,
        available: true,
        image_url: "/uploads/studio/perfume_wood.jpg",
        position: 4,
        metadata_json: {
          decant_price: 12,
          accords: [
            { name: "Boisé", color: "#7b553a", weight: 94 },
            { name: "Aromatique", color: "#4f8a5b", weight: 82 },
            { name: "Épicé frais", color: "#c98532", weight: 74 },
          ],
          notes: {
            top: ["Basilic thaï", "Poivre de Timut"],
            heart: ["Vétiver d'Haïti", "Akigalawood"],
            base: ["Ambrofix", "Patchouli d'Indonésie"],
          },
        },
      },
      {
        id: "demo-p5",
        name: "Torino21",
        brand_or_tag: "Xerjoff",
        family: "Hespéridé",
        short_description: "Menthe givrée, citron d'Amalfi, basilic et verveine. Fraîcheur de luxe pour l'été.",
        price: 195,
        unit_label: "50 ml",
        price_per_100ml: 390,
        stock: 5,
        available: true,
        image_url: "/uploads/studio/perfume_citrus.jpg",
        position: 5,
        metadata_json: {
          decant_price: 24,
          accords: [
            { name: "Hespéridé", color: "#d4b82c", weight: 92 },
            { name: "Aromatique", color: "#3d9970", weight: 88 },
            { name: "Frais vert", color: "#5cb85c", weight: 76 },
          ],
          notes: {
            top: ["Menthe", "Citron", "Basilic", "Thym"],
            heart: ["Cassis", "Romarin", "Lavande", "Jasmin"],
            base: ["Verveine", "Musc"],
          },
        },
      },
      {
        id: "demo-p6",
        name: "Oud Maracujá",
        brand_or_tag: "Maison Crivelli",
        family: "Oud & Cuir",
        short_description: "Fruit de la passion juteux percuté par un accord oud cuiré et safran puissant.",
        price: 210,
        unit_label: "50 ml",
        price_per_100ml: 420,
        stock: 1,
        available: true,
        image_url: "/uploads/studio/perfume_oud.jpg",
        position: 6,
        metadata_json: {
          decant_price: 28,
          accords: [
            { name: "Oud", color: "#5c3a21", weight: 95 },
            { name: "Fruité", color: "#d95f2b", weight: 86 },
            { name: "Cuir", color: "#4a3326", weight: 80 },
          ],
          notes: {
            top: ["Fruit de la passion", "Safran", "Rose turque"],
            heart: ["Accord Oud", "Patchouli", "Benjoin"],
            base: ["Cuir", "Akigalawood", "Ambre", "Vanille"],
          },
        },
      },
      {
        id: "demo-p7",
        name: "Side Effect",
        brand_or_tag: "Initio",
        family: "Oud & Cuir",
        short_description: "Rhum ambré, tabac, cannelle et vanille liquoreuse. Sillage magnétique de soirée.",
        price: 255,
        unit_label: "90 ml",
        price_per_100ml: 283,
        stock: 4,
        available: true,
        image_url: "/uploads/studio/perfume_burgundy.jpg",
        position: 7,
        metadata_json: {
          decant_price: 27,
          accords: [
            { name: "Rhum", color: "#8c2d3b", weight: 92 },
            { name: "Tabac", color: "#7a4a2a", weight: 85 },
            { name: "Vanille", color: "#e0b85a", weight: 82 },
          ],
          notes: {
            top: ["Cannelle", "Rhum"],
            heart: ["Tabac", "Safran"],
            base: ["Vanille", "Santal", "Hédione"],
          },
        },
      },
    ],
  },
  "maison-noisette": {
    shop: {
      id: "maison-noisette",
      name: "Maison Noisette",
      slug: "maison-noisette",
      niche: "patisserie",
      bio: "Pâtisserie artisanale & plateaux traiteur faits minute sur commande. Retrait IDF ou livraison suivie.",
      channel: "whatsapp",
      contact_handle: "+33698765432",
      display_style: "editorial",
      palette: "terracotta",
      custom_accent: "",
      inventory_enabled: false,
      low_stock_threshold: 3,
      promo_code: "BRUNCH10",
      promo_pct: 10,
      free_shipping_at: 80,
      mondial_relay_fee: 3.99,
      colissimo_fee: 6.9,
      hand_delivery_zone: "Île-de-France (Retrait atelier ou remise main propre)",
      show_nutrition: false,
      trial_days_left: 14,
    },
    products: [
      {
        id: "demo-c1",
        name: "Cookies Cœur Praliné Noisette",
        brand_or_tag: "Biscuits & Goûter",
        family: "Biscuits",
        short_description: "Pâte mi-cuite au beurre demi-sel, cœur coulant praliné noisette du Piémont et fleur de sel.",
        price: 18,
        unit_label: "Boîte de 5",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/pastry_cookies.jpg",
        position: 1,
        metadata_json: {
          batches: [
            { label: "Boîte de 5", qty: 5, price: 18 },
            { label: "Boîte de 10 (-12%)", qty: 10, price: 32 },
            { label: "Plateau 20 pièces (-20%)", qty: 20, price: 58 },
          ],
          allergens: ["Gluten", "Œufs", "Lait", "Fruits à coque"],
          nutrition: { kcal: "410 kcal / pièce", sucre: "24 g", proteines: "6 g" },
        },
      },
      {
        id: "demo-c2",
        name: "Coffret Macarons Signature",
        brand_or_tag: "Pâtisserie fine",
        family: "Macarons",
        short_description: "Assortiment vanille de Madagascar, pistache torréfiée, framboise pépin et chocolat grand cru.",
        price: 24,
        unit_label: "Coffret 12",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/pastry_macarons.jpg",
        position: 2,
        metadata_json: {
          batches: [
            { label: "Coffret 12", qty: 12, price: 24 },
            { label: "Coffret 24 (-10%)", qty: 24, price: 43 },
            { label: "Tour événement 48 (-18%)", qty: 48, price: 79 },
          ],
          allergens: ["Œufs", "Fruits à coque", "Lait"],
          nutrition: { kcal: "95 kcal / pièce", sucre: "11 g", proteines: "2 g" },
        },
      },
      {
        id: "demo-c3",
        name: "Entremet Pistache & Framboise",
        brand_or_tag: "Gâteau à partager",
        family: "Entremets",
        short_description: "Mousse légère pistache d'Iran, confit de framboises fraîches et croustillant feuilletine.",
        price: 42,
        unit_label: "6 parts",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/pastry_pistachio_raspberry.jpg",
        position: 3,
        metadata_json: {
          batches: [
            { label: "6 parts", qty: 6, price: 42 },
            { label: "8 parts", qty: 8, price: 54 },
            { label: "12 parts (Événement)", qty: 12, price: 76 },
          ],
          allergens: ["Gluten", "Œufs", "Lait", "Fruits à coque"],
          nutrition: { kcal: "340 kcal / part", sucre: "21 g", proteines: "7 g" },
        },
      },
      {
        id: "demo-c4",
        name: "Mini-Navettes Briochées Salées",
        brand_or_tag: "Cocktail & Traiteur",
        family: "Salé",
        short_description: "Assortiment saumon fumé aneth, crème de truffe & parmesan, poulet rôti estragon.",
        price: 34,
        unit_label: "Plateau de 16",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/catering_savory.jpg",
        position: 4,
        metadata_json: {
          batches: [
            { label: "Plateau 16 pièces", qty: 16, price: 34 },
            { label: "Plateau 32 pièces (-12%)", qty: 32, price: 60 },
            { label: "Cocktail 64 pièces (-18%)", qty: 64, price: 112 },
          ],
          allergens: ["Gluten", "Œufs", "Lait", "Poisson"],
          nutrition: { kcal: "145 kcal / pièce", sucre: "3 g", proteines: "7 g" },
        },
      },
      {
        id: "demo-c5",
        name: "Financiers Beurre Noisette",
        brand_or_tag: "Mignardises",
        family: "Biscuits",
        short_description: "Croûte fine caramélisée et cœur ultra-moelleux à la poudre d'amande torréfiée.",
        price: 16,
        unit_label: "Boîte de 8",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/pastry_financiers.jpg",
        position: 5,
        metadata_json: {
          batches: [
            { label: "Boîte de 8", qty: 8, price: 16 },
            { label: "Boîte de 16 (-12%)", qty: 16, price: 28 },
          ],
          allergens: ["Gluten", "Œufs", "Lait", "Fruits à coque"],
          nutrition: { kcal: "165 kcal / pièce", sucre: "13 g", proteines: "3 g" },
        },
      },
      {
        id: "demo-c6",
        name: "Flan Vanille de Madagascar",
        brand_or_tag: "Classique revisité",
        family: "Entremets",
        short_description: "Appareil crémeux infusé à 3 gousses de vanille Bourbon sur pâte feuilletée inversée.",
        price: 32,
        unit_label: "6 à 8 parts",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/pastry_flan.jpg",
        position: 6,
        metadata_json: {
          batches: [
            { label: "6 à 8 parts", qty: 8, price: 32 },
            { label: "Format réception 12 parts", qty: 12, price: 46 },
          ],
          allergens: ["Gluten", "Œufs", "Lait"],
          nutrition: { kcal: "295 kcal / part", sucre: "19 g", proteines: "6 g" },
        },
      },
      {
        id: "demo-c7",
        name: "Box Brunch Complète (Sucré + Salé)",
        brand_or_tag: "Événements & Bureau",
        family: "Événements",
        short_description: "Mini-navettes, viennoiseries maison, fruits frais, cookies praliné et jus pressés.",
        price: 68,
        unit_label: "Pour 4 personnes",
        price_per_100ml: null,
        stock: 50,
        available: true,
        image_url: "/uploads/studio/catering_brunch.jpg",
        position: 7,
        metadata_json: {
          batches: [
            { label: "Box 4 personnes", qty: 4, price: 68 },
            { label: "Box 8 personnes (-10%)", qty: 8, price: 122 },
            { label: "Buffet 16 personnes (-15%)", qty: 16, price: 230 },
          ],
          allergens: ["Gluten", "Œufs", "Lait", "Fruits à coque"],
          nutrition: { kcal: "620 kcal / pers.", sucre: "28 g", proteines: "18 g" },
        },
      },
    ],
  },
};

export function merchantToPublicProduct(p: ProductMerchant, shop: Shop): ProductPublic {
  const soldOut = !p.available || (shop.inventory_enabled && p.stock <= 0);
  const lowStockRemaining =
    shop.inventory_enabled && !soldOut && p.stock <= shop.low_stock_threshold ? p.stock : null;
  return {
    id: p.id,
    name: p.name,
    brand_or_tag: p.brand_or_tag,
    family: p.family,
    short_description: p.short_description,
    price: p.price,
    unit_label: p.unit_label,
    price_per_100ml: p.price_per_100ml,
    available: !soldOut,
    low_stock_remaining: lowStockRemaining,
    sold_out: soldOut,
    image_url: p.image_url,
    position: p.position,
    metadata_json: p.metadata_json,
  };
}

export function getDemoShop(slug: string): PublicShopPayload | null {
  const entry = DEMO_SHOPS[slug.toLowerCase()];
  if (!entry) return null;
  return {
    shop: structuredClone(entry.shop),
    products: entry.products.map((p) => merchantToPublicProduct(p, entry.shop)),
  };
}

export function getDemoMerchantBundle(niche: Niche): { shop: Shop; products: ProductMerchant[] } {
  const key = niche === "patisserie" ? "maison-noisette" : "atelier-sillage";
  const entry = DEMO_SHOPS[key];
  return {
    shop: structuredClone(entry.shop),
    products: structuredClone(entry.products),
  };
}

export function getStarterProductsForNiche(niche: Niche): ProductMerchant[] {
  return getDemoMerchantBundle(niche).products.slice(0, 5);
}
