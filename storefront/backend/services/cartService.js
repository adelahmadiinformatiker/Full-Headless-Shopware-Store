// storefront\backend\services\cartService.js
import axios from "axios";
import dotenv from "dotenv";
dotenv.config({ silent: true });

// Resolve Store API base and access key
const SHOPWARE_API_BASE =
  process.env.STORE_API_BASE || `${process.env.SHOPWARE_API_BASE}/store-api`;
const SHOPWARE_ACCESS_KEY =
  process.env.SALES_CHANNEL_ACCESS_KEY || process.env.SHOPWARE_ACCESS_KEY;

if (!SHOPWARE_API_BASE) {
  throw new Error("[cartService] STORE_API_BASE/SHOPWARE_API_BASE is missing");
}
if (!SHOPWARE_ACCESS_KEY) {
  throw new Error(
    "[cartService] SALES_CHANNEL_ACCESS_KEY/SHOPWARE_ACCESS_KEY is missing"
  );
}

// Build headers for Shopware Store API
function buildHeaders(contextToken) {
  const h = {
    "sw-access-key": SHOPWARE_ACCESS_KEY,
    "Content-Type": "application/json",
    Accept: "application/json",
  };
  if (contextToken) h["sw-context-token"] = contextToken;
  return h;
}

// Centralized axios call with better error surface
async function callShopware(method, url, { headers, data } = {}) {
  try {
    const res = await axios({
      method,
      url,
      headers,
      data,
      validateStatus: () => true,
    });
    if (res.status >= 200 && res.status < 300) return res;
    const errPayload =
      typeof res.data === "object" ? res.data : { message: String(res.data) };
    const error = new Error(
      `[Shopware] ${method.toUpperCase()} ${url} -> ${res.status}`
    );
    error.status = res.status;
    error.data = errPayload;
    throw error;
  } catch (e) {
    // Axios/network or server error
    if (e.response) {
      const error = new Error(
        `[Shopware] ${method.toUpperCase()} ${url} -> ${e.response.status}`
      );
      error.status = e.response.status;
      error.data = e.response.data;
      throw error;
    }
    throw e;
  }
}

// ───────────────────────── Get current cart
export async function getCart(contextToken) {
  const url = `${SHOPWARE_API_BASE}/checkout/cart`;
  const res = await callShopware("get", url, {
    headers: buildHeaders(contextToken),
  });
  return res.data; // Cart object
}

// ───────────────────────── Add or Update Cart Line Items
export async function addItemToCart(contextToken, identifier, quantity = 1) {
  const url = `${SHOPWARE_API_BASE}/checkout/cart/line-item`;

  if (!identifier) {
    throw new Error("[cartService] Missing identifier for add/update");
  }

  console.log("[cartService] addItemToCart() →", { identifier, quantity });

  let itemPayload;

  if (
    typeof identifier === "object" &&
    identifier.id &&
    /^[0-9a-fA-F-]{36}$/.test(identifier.id)
  ) {
    // Object with UUID → treat as update
    console.log(
      "[cartService] Treating identifier OBJECT as lineItemId (update)"
    );

    // 🔎 Debug logs
    console.log("[DEBUG] identifier object:", identifier);
    console.log("[DEBUG] chosen quantity (final!):", quantity);

    itemPayload = {
      id: identifier.id,
      type: "product", // must always be product for Shopware
      // quantity here MUST be the FINAL number (e.g. 54, not +1)
      quantity: Number(quantity),
    };
  } else if (typeof identifier === "object") {
    // Full item object
    console.log("[cartService] Treating identifier as full item object");
    itemPayload = {
      ...identifier,
      type: identifier.type || "product",
      quantity: Number(identifier.quantity ?? quantity) || 1,
    };
  } else if (/^[0-9a-fA-F-]{36}$/.test(identifier)) {
    // Plain UUID string → update
    console.log("[cartService] Treating identifier as lineItemId (update)");

    // 🔎 Debug logs
    console.log("[DEBUG] plain UUID quantity (final!):", quantity);

    itemPayload = {
      id: identifier,
      type: "product",
      quantity: Number(quantity),
    };
  } else {
    // ProductId → add new line item
    console.log("[cartService] Treating identifier as productId (add)");
    itemPayload = {
      type: "product",
      referencedId: identifier,
      quantity: Number(quantity) || 1,
    };
  }

  const payload = { items: [itemPayload] };
  console.log(
    "[cartService] addItemToCart payload:",
    JSON.stringify(payload, null, 2)
  );

  const method = itemPayload.id ? "patch" : "post";

  const res = await callShopware(method, url, {
    headers: buildHeaders(contextToken),
    data: payload,
  });

  console.log("[cartService] ✅ Shopware response received");
  return res.data; // Shopware returns the updated cart
}
// ───────────────────────── Remove a line item from cart
export async function removeItemFromCart(contextToken, lineItemId) {
  const url = `${SHOPWARE_API_BASE}/checkout/cart/line-item/delete`;
  const payload = { ids: [lineItemId] };
  const res = await callShopware("post", url, {
    headers: buildHeaders(contextToken),
    data: payload,
  });
  return res.data; // Updated cart
}

// ───────────────────────── Clear Cart
export async function clearCart(contextToken) {
  const url = `${SHOPWARE_API_BASE}/checkout/cart`;
  const res = await callShopware("delete", url, {
    headers: buildHeaders(contextToken),
  });
  return res.data; // Updated (empty) cart
}
