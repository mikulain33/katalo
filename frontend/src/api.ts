import type { OrderRecord, ProductMerchant, PublicShopPayload, Shop } from "./types";

const TOKEN_KEY = "katalo_token";

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY);
}

export function setToken(token: string | null) {
  if (token) localStorage.setItem(TOKEN_KEY, token);
  else localStorage.removeItem(TOKEN_KEY);
}

async function request<T>(url: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) headers["Authorization"] = `Bearer ${token}`;
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, { ...options, headers });
  if (!res.ok) {
    let detail = `Erreur ${res.status}`;
    try {
      const data = await res.json();
      if (data?.detail) detail = typeof data.detail === "string" ? data.detail : JSON.stringify(data.detail);
    } catch {
      // ignore non-json error
    }
    throw new Error(detail);
  }
  if (res.status === 204) return undefined as T;
  return res.json();
}

export const api = {
  // Auth
  login: (email: string, password: string) =>
    request<{ access_token: string; shop_slug: string }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    }),
  register: (payload: { email: string; password: string; shop_name: string; niche: string; contact_handle: string }) =>
    request<{ access_token: string; shop_slug: string }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  // Merchant shop
  getMyShop: () => request<Shop>("/api/shops/me"),
  updateMyShop: (patch: Partial<Shop>) =>
    request<Shop>("/api/shops/me", { method: "PATCH", body: JSON.stringify(patch) }),

  // Merchant products
  listProducts: () => request<ProductMerchant[]>("/api/products"),
  createProduct: (payload: Partial<ProductMerchant>) =>
    request<ProductMerchant>("/api/products", { method: "POST", body: JSON.stringify(payload) }),
  updateProduct: (id: number, patch: Partial<ProductMerchant>) =>
    request<ProductMerchant>(`/api/products/${id}`, { method: "PATCH", body: JSON.stringify(patch) }),
  deleteProduct: (id: number) => request<void>(`/api/products/${id}`, { method: "DELETE" }),
  uploadProductImage: (id: number, file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    return request<ProductMerchant>(`/api/products/${id}/image`, { method: "POST", body: fd });
  },

  // Merchant orders
  listOrders: () => request<OrderRecord[]>("/api/orders"),
  updateOrderStatus: (id: number, status: "pending" | "confirmed" | "cancelled") =>
    request<OrderRecord>(`/api/orders/${id}/status`, { method: "PATCH", body: JSON.stringify({ status }) }),

  // Public storefront
  getPublicShop: (slug: string) => request<PublicShopPayload>(`/api/public/shops/${encodeURIComponent(slug)}`),
  createPublicOrder: (
    slug: string,
    payload: {
      customer_name: string;
      customer_contact: string;
      note: string;
      promo_code: string;
      items: Array<{ product_id: number; variant: string; qty: number; unit_price: number }>;
    }
  ) =>
    request<OrderRecord>(`/api/public/shops/${encodeURIComponent(slug)}/orders`, {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};
