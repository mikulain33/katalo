import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentData,
  type UpdateData,
} from "firebase/firestore";
import { getDemoShop, getStarterProductsForNiche, merchantToPublicProduct } from "./demoData";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import type {
  DeliveryMethod,
  Niche,
  OrderRecord,
  ProductMerchant,
  PublicShopPayload,
  Shop,
} from "./types";

function slugify(text: string): string {
  const clean = text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return clean.length >= 2 ? clean.slice(0, 50) : "ma-boutique";
}

export function getDeliveryOptionLabel(
  shop: Shop,
  method: DeliveryMethod,
  freeShippingUnlocked: boolean
): { label: string; fee: number } {
  if (method === "hand_idf") {
    return {
      label: `Remise en main propre (${shop.hand_delivery_zone || "Île-de-France"})`,
      fee: 0,
    };
  }
  if (method === "colissimo") {
    const base = Number(shop.colissimo_fee ?? 6.9);
    return {
      label: freeShippingUnlocked ? "Colissimo Domicile 48h (Livraison offerte)" : `Colissimo Domicile 48h (+${base.toFixed(2)} €)`,
      fee: freeShippingUnlocked ? 0 : base,
    };
  }
  const base = Number(shop.mondial_relay_fee ?? 3.99);
  return {
    label: freeShippingUnlocked ? "Mondial Relay (Livraison offerte)" : `Mondial Relay (+${base.toFixed(2)} €)`,
    fee: freeShippingUnlocked ? 0 : base,
  };
}

export function buildWhatsappUrl(shop: Shop, message: string): string {
  if (shop.channel === "instagram") {
    const handle = (shop.contact_handle || "").replace(/^@/, "").trim();
    return `https://ig.me/m/${encodeURIComponent(handle)}`;
  }
  const digits = (shop.contact_handle || "").replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function formatOrderMessage(params: {
  shop: Shop;
  items: Array<{ name: string; variant: string; qty: number; line_total: number }>;
  promoCode: string;
  discount: number;
  deliveryLabel: string;
  shippingFee: number;
  total: number;
  firstName: string;
  lastName: string;
  postalCode: string;
  contact: string;
  note: string;
}): string {
  const {
    shop,
    items,
    promoCode,
    discount,
    deliveryLabel,
    shippingFee,
    total,
    firstName,
    lastName,
    postalCode,
    contact,
    note,
  } = params;
  const fullName = [firstName.trim(), lastName.trim()].filter(Boolean).join(" ");
  const lines = [`Bonjour ${shop.name}, voici ma commande :`];
  for (const it of items) {
    const v = it.variant ? ` (${it.variant})` : "";
    lines.push(`- ${it.qty}x ${it.name}${v} : ${it.line_total.toFixed(2)} €`);
  }
  if (discount > 0 && promoCode) {
    lines.push(`Code promo ${promoCode} : -${discount.toFixed(2)} €`);
  }
  lines.push(`Livraison : ${deliveryLabel}${shippingFee > 0 ? "" : " — Gratuit"}`);
  lines.push(`Total estimé : ${total.toFixed(2)} €`);
  if (fullName || postalCode.trim()) {
    lines.push(`Client : ${fullName || "Non précisé"}${postalCode.trim() ? ` (CP : ${postalCode.trim()})` : ""}`);
  }
  if (contact.trim()) lines.push(`Contact : ${contact.trim()}`);
  if (note.trim()) lines.push(`Précision : ${note.trim()}`);
  return lines.join("\n");
}

function mapDocToShop(id: string, d: DocumentData): Shop {
  const createdMs = d.createdAt?.toMillis?.() ?? Date.now();
  const elapsedDays = Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24));
  const trialDaysLeft = Math.max(0, 14 - elapsedDays);
  return {
    id,
    ownerId: d.ownerId,
    isPublic: d.isPublic !== false,
    name: d.name || "",
    slug: d.slug || id,
    niche: (d.niche === "patisserie" ? "patisserie" : "parfum") as Niche,
    bio: d.bio || "",
    channel: d.channel === "instagram" ? "instagram" : "whatsapp",
    contact_handle: d.contactHandle || "",
    display_style: d.displayStyle || "editorial",
    palette: d.palette || "ambre",
    custom_accent: d.customAccent || "",
    inventory_enabled: Boolean(d.inventoryEnabled),
    low_stock_threshold: Number(d.lowStockThreshold ?? 3),
    promo_code: d.promoCode || "",
    promo_pct: Number(d.promoPct ?? 0),
    free_shipping_at: Number(d.freeShippingAt ?? 150),
    mondial_relay_fee: Number(d.mondialRelayFee ?? 3.99),
    colissimo_fee: Number(d.colissimoFee ?? 6.9),
    hand_delivery_zone: d.handDeliveryZone || "Île-de-France (IDF)",
    show_nutrition: Boolean(d.showNutrition),
    show_allergens: d.showAllergens !== false,
    show_note_icons: d.showNoteIcons !== false,
    trial_days_left: trialDaysLeft,
  };
}

function mapDocToMerchantProduct(id: string, d: DocumentData): ProductMerchant {
  return {
    id,
    name: d.name || "",
    brand_or_tag: d.brandOrTag || "",
    family: d.family || "",
    short_description: d.shortDescription || "",
    price: Number(d.price ?? 0),
    unit_label: d.unitLabel || "",
    price_per_100ml: d.pricePer100ml ?? null,
    stock: Number(d.stock ?? 0),
    available: d.available !== false,
    image_url: d.imageUrl || "",
    position: Number(d.position ?? 0),
    metadata_json: d.metadata || {},
  };
}

async function compressImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Impossible de lire l'image"));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format d'image invalide"));
      img.onload = () => {
        const maxDim = 560;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas non supporté"));
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL("image/jpeg", 0.75));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const api = {
  async getMyShop(): Promise<Shop | null> {
    const user = auth.currentUser;
    if (!user) return null;
    try {
      const q = query(collection(db, "shops"), where("ownerId", "==", user.uid));
      const snap = await getDocs(q);
      if (snap.empty) return null;
      const d = snap.docs[0];
      return mapDocToShop(d.id, d.data());
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, "shops");
    }
  },

  async createMyShop(input: {
    name: string;
    niche: Niche;
    contact_handle: string;
    presetShop?: Shop;
    presetProducts?: ProductMerchant[];
  }): Promise<Shop> {
    const user = auth.currentUser;
    if (!user) throw new Error("Connexion Google requise.");
    const base = slugify(input.name);
    let slug = base;
    for (let i = 2; i <= 15; i++) {
      try {
        const existing = await getDoc(doc(db, "shops", slug));
        if (!existing.exists()) break;
      } catch {
        // Slug exists as another merchant's private shop -> try next suffix
      }
      slug = `${base}-${i}`;
    }

    const ps = input.presetShop;
    const payload = {
      ownerId: user.uid,
      slug,
      isPublic: true,
      name: input.name.trim().slice(0, 120),
      niche: input.niche,
      bio:
        ps?.bio ||
        (input.niche === "parfum"
          ? "Parfums de niche & décants disponibles sur commande WhatsApp."
          : "Pâtisserie artisanale & plateaux traiteur faits minute sur commande."),
      channel: ps?.channel || "whatsapp",
      contactHandle: (input.contact_handle || ps?.contact_handle || "+33612345678").trim().slice(0, 80),
      displayStyle: ps?.display_style || "editorial",
      palette: ps?.palette || (input.niche === "parfum" ? "ambre" : "terracotta"),
      customAccent: ps?.custom_accent || "",
      inventoryEnabled: ps?.inventory_enabled ?? (input.niche === "parfum"),
      lowStockThreshold: ps?.low_stock_threshold ?? 3,
      promoCode: ps?.promo_code ?? "",
      promoPct: ps?.promo_pct ?? 0,
      freeShippingAt: ps?.free_shipping_at ?? (input.niche === "parfum" ? 180 : 80),
      mondialRelayFee: ps?.mondial_relay_fee ?? 3.99,
      colissimoFee: ps?.colissimo_fee ?? 6.9,
      handDeliveryZone: ps?.hand_delivery_zone || "Île-de-France (IDF)",
      showNutrition: ps?.show_nutrition ?? false,
      showAllergens: ps?.show_allergens !== false,
      showNoteIcons: ps?.show_note_icons !== false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, "shops", slug), payload);
      const starters = input.presetProducts?.length ? input.presetProducts : getStarterProductsForNiche(input.niche);
      for (const s of starters) {
        await addDoc(collection(db, "shops", slug, "products"), {
          ownerId: user.uid,
          name: s.name,
          brandOrTag: s.brand_or_tag,
          family: s.family,
          shortDescription: s.short_description,
          price: s.price,
          unitLabel: s.unit_label,
          pricePer100ml: s.price_per_100ml ?? null,
          stock: s.stock ?? 6,
          available: s.available !== false,
          imageUrl: s.image_url,
          position: s.position,
          metadata: s.metadata_json || {},
          createdAt: serverTimestamp(),
        });
      }
      const created = await getDoc(doc(db, "shops", slug));
      return mapDocToShop(created.id, created.data()!);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shops/${slug}`);
    }
  },

  async updateMyShop(slug: string, patch: Partial<Shop>): Promise<Shop> {
    const updateData: UpdateData<DocumentData> = { updatedAt: serverTimestamp() };
    if (patch.name !== undefined) updateData.name = patch.name.trim().slice(0, 120);
    if (patch.bio !== undefined) updateData.bio = patch.bio.slice(0, 500);
    if (patch.channel !== undefined) updateData.channel = patch.channel;
    if (patch.contact_handle !== undefined) updateData.contactHandle = patch.contact_handle.slice(0, 80);
    if (patch.display_style !== undefined) updateData.displayStyle = patch.display_style;
    if (patch.palette !== undefined) updateData.palette = patch.palette;
    if (patch.custom_accent !== undefined) updateData.customAccent = patch.custom_accent.slice(0, 16);
    if (patch.inventory_enabled !== undefined) updateData.inventoryEnabled = patch.inventory_enabled;
    if (patch.low_stock_threshold !== undefined) updateData.lowStockThreshold = Math.max(1, Math.min(100, patch.low_stock_threshold));
    if (patch.promo_code !== undefined) updateData.promoCode = patch.promo_code.trim().slice(0, 40);
    if (patch.promo_pct !== undefined) updateData.promoPct = Math.max(0, Math.min(90, patch.promo_pct));
    if (patch.free_shipping_at !== undefined) updateData.freeShippingAt = Math.max(0, patch.free_shipping_at);
    if (patch.mondial_relay_fee !== undefined) updateData.mondialRelayFee = Math.max(0, Math.min(100, patch.mondial_relay_fee));
    if (patch.colissimo_fee !== undefined) updateData.colissimoFee = Math.max(0, Math.min(100, patch.colissimo_fee));
    if (patch.hand_delivery_zone !== undefined) updateData.handDeliveryZone = patch.hand_delivery_zone.slice(0, 120);
    if (patch.show_nutrition !== undefined) updateData.showNutrition = patch.show_nutrition;
    if (patch.show_allergens !== undefined) updateData.showAllergens = patch.show_allergens;
    if (patch.show_note_icons !== undefined) updateData.showNoteIcons = patch.show_note_icons;
    if (patch.isPublic !== undefined) updateData.isPublic = patch.isPublic;

    try {
      const ref = doc(db, "shops", slug);
      await updateDoc(ref, updateData);
      const fresh = await getDoc(ref);
      return mapDocToShop(fresh.id, fresh.data()!);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${slug}`);
    }
  },

  async listProducts(slug: string): Promise<ProductMerchant[]> {
    try {
      const snap = await getDocs(collection(db, "shops", slug, "products"));
      return snap.docs
        .map((d) => mapDocToMerchantProduct(d.id, d.data()))
        .sort((a, b) => a.position - b.position);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `shops/${slug}/products`);
    }
  },

  async createProduct(slug: string, payload: Partial<ProductMerchant>): Promise<ProductMerchant> {
    const user = auth.currentUser;
    if (!user) throw new Error("Connexion requise");
    const docData = {
      ownerId: user.uid,
      name: (payload.name || "").trim().slice(0, 160),
      brandOrTag: (payload.brand_or_tag || "").trim().slice(0, 120),
      family: (payload.family || "").trim().slice(0, 80),
      shortDescription: (payload.short_description || "").trim().slice(0, 1000),
      price: Math.max(0, Number(payload.price ?? 0)),
      unitLabel: (payload.unit_label || "Unité").trim().slice(0, 60),
      pricePer100ml: payload.price_per_100ml ?? null,
      stock: Math.max(0, Number(payload.stock ?? 5)),
      available: payload.available !== false,
      imageUrl: payload.image_url || "",
      position: Number(payload.position ?? 100),
      metadata: payload.metadata_json || {},
      createdAt: serverTimestamp(),
    };
    try {
      const ref = await addDoc(collection(db, "shops", slug, "products"), docData);
      const snap = await getDoc(ref);
      return mapDocToMerchantProduct(snap.id, snap.data()!);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `shops/${slug}/products`);
    }
  },

  async updateProduct(slug: string, productId: string, patch: Partial<ProductMerchant>): Promise<ProductMerchant> {
    const updateData: UpdateData<DocumentData> = {};
    if (patch.name !== undefined) updateData.name = patch.name.trim().slice(0, 160);
    if (patch.brand_or_tag !== undefined) updateData.brandOrTag = patch.brand_or_tag.slice(0, 120);
    if (patch.family !== undefined) updateData.family = patch.family.slice(0, 80);
    if (patch.short_description !== undefined) updateData.shortDescription = patch.short_description.slice(0, 1000);
    if (patch.price !== undefined) updateData.price = Math.max(0, Number(patch.price));
    if (patch.unit_label !== undefined) updateData.unitLabel = patch.unit_label.slice(0, 60);
    if (patch.stock !== undefined) updateData.stock = Math.max(0, Number(patch.stock));
    if (patch.available !== undefined) updateData.available = patch.available;
    if (patch.image_url !== undefined) updateData.imageUrl = patch.image_url;

    try {
      const ref = doc(db, "shops", slug, "products", productId);
      await updateDoc(ref, updateData);
      const snap = await getDoc(ref);
      return mapDocToMerchantProduct(snap.id, snap.data()!);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${slug}/products/${productId}`);
    }
  },

  async uploadProductImage(slug: string, productId: string, file: File): Promise<ProductMerchant> {
    const dataUrl = await compressImageToDataUrl(file);
    return this.updateProduct(slug, productId, { image_url: dataUrl });
  },

  async compressLocalImage(file: File): Promise<string> {
    return compressImageToDataUrl(file);
  },

  async deleteProduct(slug: string, productId: string): Promise<void> {
    try {
      await deleteDoc(doc(db, "shops", slug, "products", productId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `shops/${slug}/products/${productId}`);
    }
  },

  async listOrders(shop: Shop): Promise<OrderRecord[]> {
    const user = auth.currentUser;
    if (!user) return [];
    try {
      const q = query(
        collection(db, "shops", shop.slug, "orders"),
        where("shopOwnerId", "==", user.uid)
      );
      const snap = await getDocs(q);
      return snap.docs.map((d) => {
        const data = d.data();
        const msg = data.whatsappMessage || "";
        return {
          id: d.id,
          customer_name: data.customerName || "",
          customer_postal_code: data.customerPostalCode || "",
          customer_contact: data.customerContact || "",
          delivery_method: data.deliveryMethod || "hand_idf",
          shipping_fee: Number(data.shippingFee ?? 0),
          note: data.note || "",
          items_json: data.items || [],
          promo_code: data.promoCode || "",
          discount_amount: Number(data.discountAmount ?? 0),
          total_amount: Number(data.totalAmount ?? 0),
          status: data.status || "pending",
          whatsapp_message: msg,
          whatsapp_url: buildWhatsappUrl(shop, msg),
          created_at: data.createdAt?.toDate?.()?.toISOString?.() || new Date().toISOString(),
        };
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `shops/${shop.slug}/orders`);
    }
  },

  async updateOrderStatus(
    shop: Shop,
    order: OrderRecord,
    newStatus: "pending" | "confirmed" | "cancelled",
    products: ProductMerchant[]
  ): Promise<OrderRecord> {
    try {
      const ref = doc(db, "shops", shop.slug, "orders", order.id);
      await updateDoc(ref, { status: newStatus });

      if (shop.inventory_enabled && order.status !== newStatus) {
        for (const it of order.items_json) {
          const prod = products.find((p) => p.id === it.product_id);
          if (!prod) continue;
          if (newStatus === "confirmed" && order.status !== "confirmed") {
            await this.updateProduct(shop.slug, prod.id, { stock: Math.max(0, prod.stock - it.qty) });
          } else if (order.status === "confirmed" && newStatus !== "confirmed") {
            await this.updateProduct(shop.slug, prod.id, { stock: prod.stock + it.qty });
          }
        }
      }
      return { ...order, status: newStatus };
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `shops/${shop.slug}/orders/${order.id}`);
    }
  },

  async getPublicShop(slug: string): Promise<PublicShopPayload> {
    const clean = slug.trim().toLowerCase();
    try {
      const shopSnap = await getDoc(doc(db, "shops", clean));
      if (shopSnap.exists()) {
        const shop = mapDocToShop(shopSnap.id, shopSnap.data());
        const prodSnap = await getDocs(collection(db, "shops", clean, "products"));
        const products = prodSnap.docs
          .map((d) => mapDocToMerchantProduct(d.id, d.data()))
          .sort((a, b) => a.position - b.position)
          .map((p) => merchantToPublicProduct(p, shop));
        return { shop, products };
      }
    } catch (err) {
      const demo = getDemoShop(clean);
      if (demo) return demo;
      handleFirestoreError(err, OperationType.GET, `shops/${clean}`);
    }

    const demo = getDemoShop(clean);
    if (demo) return demo;
    throw new Error("Boutique introuvable.");
  },

  async createPublicOrder(
    shop: Shop,
    payload: {
      customer_first_name: string;
      customer_last_name: string;
      customer_postal_code: string;
      customer_contact: string;
      delivery_method: DeliveryMethod;
      note: string;
      promo_code: string;
      items: Array<{ product_id: string; name: string; variant: string; qty: number; unit_price: number }>;
    }
  ): Promise<OrderRecord> {
    const enriched = payload.items.map((it) => ({
      ...it,
      line_total: +(it.unit_price * it.qty).toFixed(2),
    }));
    const subtotal = enriched.reduce((acc, it) => acc + it.line_total, 0);
    const promoValid =
      Boolean(shop.promo_code) &&
      payload.promo_code.trim().toUpperCase() === shop.promo_code.trim().toUpperCase() &&
      shop.promo_pct > 0;
    const discount = promoValid ? +(subtotal * (shop.promo_pct / 100)).toFixed(2) : 0;
    const afterDiscount = Math.max(0, +(subtotal - discount).toFixed(2));
    const freeShipUnlocked = shop.free_shipping_at > 0 && afterDiscount >= shop.free_shipping_at;
    const delivery = getDeliveryOptionLabel(shop, payload.delivery_method, freeShipUnlocked);
    const total = +(afterDiscount + delivery.fee).toFixed(2);
    const fullName = [payload.customer_first_name.trim(), payload.customer_last_name.trim()].filter(Boolean).join(" ");

    const msg = formatOrderMessage({
      shop,
      items: enriched,
      promoCode: promoValid ? shop.promo_code : "",
      discount,
      deliveryLabel: delivery.label,
      shippingFee: delivery.fee,
      total,
      firstName: payload.customer_first_name,
      lastName: payload.customer_last_name,
      postalCode: payload.customer_postal_code,
      contact: payload.customer_contact,
      note: payload.note,
    });

    let orderId = `WA-${Math.floor(1000 + Math.random() * 9000)}`;
    const user = auth.currentUser;
    if (user && shop.ownerId) {
      try {
        const ref = await addDoc(collection(db, "shops", shop.slug, "orders"), {
          shopOwnerId: shop.ownerId,
          customerId: user.uid,
          customerName: fullName.slice(0, 120),
          customerPostalCode: payload.customer_postal_code.trim().slice(0, 20),
          customerContact: payload.customer_contact.trim().slice(0, 120),
          deliveryMethod: payload.delivery_method,
          shippingFee: delivery.fee,
          note: payload.note.trim().slice(0, 500),
          items: enriched,
          promoCode: promoValid ? shop.promo_code : "",
          discountAmount: discount,
          totalAmount: total,
          status: "pending",
          whatsappMessage: msg.slice(0, 2000),
          createdAt: serverTimestamp(),
        });
        orderId = ref.id.slice(0, 6).toUpperCase();
      } catch {
        // Non-blocking: buyer still gets their WhatsApp checkout message
      }
    }

    return {
      id: orderId,
      customer_first_name: payload.customer_first_name,
      customer_last_name: payload.customer_last_name,
      customer_name: fullName,
      customer_postal_code: payload.customer_postal_code,
      customer_contact: payload.customer_contact,
      delivery_method: payload.delivery_method,
      delivery_label: delivery.label,
      shipping_fee: delivery.fee,
      note: payload.note,
      items_json: enriched,
      promo_code: promoValid ? shop.promo_code : "",
      discount_amount: discount,
      total_amount: total,
      status: "pending",
      whatsapp_message: msg,
      whatsapp_url: buildWhatsappUrl(shop, msg),
      created_at: new Date().toISOString(),
    };
  },
};
