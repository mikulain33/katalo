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
import { getDemoShop, getStarterProductsForNiche } from "./demoData";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";
import type {
  Niche,
  OrderRecord,
  ProductMerchant,
  ProductPublic,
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

function buildWhatsappUrl(shop: Shop, message: string): string {
  if (shop.channel === "instagram") {
    const handle = (shop.contact_handle || "").replace(/^@/, "").trim();
    return `https://ig.me/m/${encodeURIComponent(handle)}`;
  }
  const digits = (shop.contact_handle || "").replace(/[^0-9]/g, "");
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

function formatOrderMessage(
  shop: Shop,
  items: Array<{ name: string; variant: string; qty: number; line_total: number }>,
  promoCode: string,
  discount: number,
  total: number,
  customerName: string,
  note: string
): string {
  const lines = [`Bonjour ${shop.name}, voici ma commande :`];
  for (const it of items) {
    const v = it.variant ? ` (${it.variant})` : "";
    lines.push(`- ${it.qty}x ${it.name}${v} : ${it.line_total.toFixed(2)} €`);
  }
  if (discount > 0 && promoCode) {
    lines.push(`Code promo ${promoCode} : -${discount.toFixed(2)} €`);
  }
  lines.push(`Total estimé : ${total.toFixed(2)} €`);
  if (customerName.trim()) lines.push(`Nom : ${customerName.trim()}`);
  if (note.trim()) lines.push(`Précision : ${note.trim()}`);
  return lines.join("\n");
}

function mapDocToShop(id: string, d: DocumentData): Shop {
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
    display_style: d.displayStyle || "minimal",
    palette: d.palette || "ambre",
    custom_accent: d.customAccent || "",
    inventory_enabled: Boolean(d.inventoryEnabled),
    low_stock_threshold: Number(d.lowStockThreshold ?? 3),
    promo_code: d.promoCode || "",
    promo_pct: Number(d.promoPct ?? 0),
    free_shipping_at: Number(d.freeShippingAt ?? 0),
    show_nutrition: Boolean(d.showNutrition),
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

function toPublicProduct(p: ProductMerchant, shop: Shop): ProductPublic {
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
  // Find the signed-in merchant's shop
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

  // Create a new shop for the signed-in merchant (+ seed starter products)
  async createMyShop(input: { name: string; niche: Niche; contact_handle: string }): Promise<Shop> {
    const user = auth.currentUser;
    if (!user) throw new Error("Connexion Google requise.");
    const base = slugify(input.name);
    let slug = base;
    for (let i = 2; i <= 15; i++) {
      const existing = await getDoc(doc(db, "shops", slug));
      if (!existing.exists()) break;
      slug = `${base}-${i}`;
    }

    const payload = {
      ownerId: user.uid,
      slug,
      isPublic: true,
      name: input.name.trim().slice(0, 120),
      niche: input.niche,
      bio:
        input.niche === "parfum"
          ? "Parfums de niche & décants disponibles sur commande WhatsApp."
          : "Pâtisserie artisanale & plateaux traiteur faits minute sur commande.",
      channel: "whatsapp",
      contactHandle: (input.contact_handle || "+33612345678").trim().slice(0, 80),
      displayStyle: input.niche === "parfum" ? "minimal" : "editorial",
      palette: input.niche === "parfum" ? "ambre" : "terracotta",
      customAccent: "",
      inventoryEnabled: input.niche === "parfum",
      lowStockThreshold: 3,
      promoCode: "",
      promoPct: 0,
      freeShippingAt: 0,
      showNutrition: false,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, "shops", slug), payload);
      // Seed 4 starter products with studio photos so the merchant starts with a live-ready catalog
      const starters = getStarterProductsForNiche(input.niche);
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
          stock: 6,
          available: true,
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
    if (patch.show_nutrition !== undefined) updateData.showNutrition = patch.show_nutrition;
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
          customer_contact: data.customerContact || "",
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

      // Adjust stock automatically when inventory is enabled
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

  // Public storefront lookup: checks Firestore first, then falls back to built-in demo storefronts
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
          .map((p) => toPublicProduct(p, shop));
        return { shop, products };
      }
    } catch (err) {
      // If demo slug exists locally, allow graceful demo fallback
      const demo = getDemoShop(clean);
      if (demo) return demo;
      handleFirestoreError(err, OperationType.GET, `shops/${clean}`);
    }

    const demo = getDemoShop(clean);
    if (demo) return demo;
    throw new Error("Boutique introuvable.");
  },

  // Public checkout: immediately builds WhatsApp/DM link (no login required for buyer),
  // and logs the order into Firestore if the user is signed in on a real Firestore shop.
  async createPublicOrder(
    shop: Shop,
    payload: {
      customer_name: string;
      customer_contact: string;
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
    const total = Math.max(0, +(subtotal - discount).toFixed(2));
    const msg = formatOrderMessage(
      shop,
      enriched,
      promoValid ? shop.promo_code : "",
      discount,
      total,
      payload.customer_name,
      payload.note
    );

    let orderId = `WA-${Math.floor(1000 + Math.random() * 9000)}`;
    const user = auth.currentUser;
    if (user && shop.ownerId) {
      try {
        const ref = await addDoc(collection(db, "shops", shop.slug, "orders"), {
          shopOwnerId: shop.ownerId,
          customerId: user.uid,
          customerName: payload.customer_name.trim().slice(0, 120),
          customerContact: payload.customer_contact.trim().slice(0, 120),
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
        // Non-blocking: still let buyer send WhatsApp message
      }
    }

    return {
      id: orderId,
      customer_name: payload.customer_name,
      customer_contact: payload.customer_contact,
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
