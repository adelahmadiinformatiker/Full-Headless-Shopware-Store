// storefront/frontend/src/services/cartApiClient.js

const API_BASE = import.meta.env.VITE_BACKEND_URL || "http://localhost:4000";
let ctxToken = localStorage.getItem("sw-context-token") || "";

// Helper for API calls
async function request(url, options = {}) {
  const res = await fetch(`${API_BASE}${url}`, {
    headers: {
      "Content-Type": "application/json",
      "sw-context-token": ctxToken || "",
      ...(options.headers || {}),
    },
    credentials: "include",
    ...options,
  });

  const newToken = res.headers.get("sw-context-token");
  if (newToken && newToken !== ctxToken) {
    ctxToken = newToken;
    localStorage.setItem("sw-context-token", ctxToken);
  }

  if (!res.ok) {
    const errorText = await res.text();
    console.error("[cartApiClient] Details:", res.status, errorText);
    throw new Error(
      `[cartApiClient] ${res.status} ${res.statusText}: ${errorText}`
    );
  }
  return res.json();
}

// === Cart API Client ===

// Get current cart
export async function apiGetCart() {
  return request("/api/checkout/cart", { method: "GET" });
}

// Add product to cart (new item)
export async function apiAddToCart(productId, quantity = 1) {
  return request("/api/checkout/cart/line-item", {
    method: "POST",
    body: JSON.stringify({
      items: [{ referencedId: productId, quantity: Number(quantity) }],
    }),
  });
}

// Update item quantity (existing line item)
export async function apiUpdateCartItemQuantity(lineItemId, quantity) {
  return request("/api/checkout/cart/line-item", {
    method: "POST", // unified with backend logic
    body: JSON.stringify({
      items: [{ id: lineItemId, quantity: Number(quantity) }],
    }),
  });
}

// Remove item from cart
export async function apiRemoveFromCart(lineItemId) {
  return request("/api/checkout/cart/line-item/delete", {
    method: "POST",
    body: JSON.stringify({ ids: [lineItemId] }),
  });
}

// Clear Cart
export async function apiClearCart() {
  return request("/api/checkout/cart", { method: "DELETE" });
}
