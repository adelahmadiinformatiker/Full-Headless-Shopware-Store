// storefront/frontend/src/context/CartContext.jsx

import React, { createContext, useContext, useEffect, useState } from "react";
import {
  apiGetCart,
  apiAddToCart,
  apiRemoveFromCart,
  apiUpdateCartItemQuantity,
} from "../services/cartApiClient";

const CartContext = createContext();

export const CartProvider = ({ children }) => {
  const [cartItems, setCartItems] = useState([]);
  const [totalQuantity, setTotalQuantity] = useState(0);

  const refreshCart = async () => {
    try {
      const cart = await apiGetCart();
      const fallback = JSON.parse(localStorage.getItem("guestCart") || "[]");

      // Normalize lineItems into an array (Shopware may return an object)
      let itemsArray = [];
      if (cart?.lineItems) {
        itemsArray = Array.isArray(cart.lineItems)
          ? cart.lineItems
          : Object.values(cart.lineItems);
      }

      const effective = itemsArray.length ? itemsArray : fallback;
      // console.log("[CartContext] lineItems from API:", cart?.lineItems);

      console.log(
        "[CartContext] 🔄 Final effective items:",
        effective.map((i) => ({
          id: i.id,
          referencedId: i.referencedId,
          qty: i.quantity,
          label: i.label,
        }))
      );

      setCartItems(effective);

      const total = effective.reduce(
        (sum, item) => sum + (Number(item.quantity) || 0),
        0
      );
      setTotalQuantity(total);

      if (itemsArray.length) {
        localStorage.removeItem("guestCart");
      } else {
        localStorage.setItem("guestCart", JSON.stringify(fallback));
      }
      console.log("[CartContext] Refreshed cart:", effective);
    } catch (e) {
      console.error("[CartContext] Failed to refresh cart:", e);
    }
  };

  const addItem = async (productId, quantity = 1) => {
    try {
      await apiAddToCart(productId, quantity);
      await refreshCart();
    } catch (e) {
      console.error("[CartContext] Add failed:", e);
      throw e;
    }
  };

  const updateItemQuantity = async (id, qty) => {
    try {
      await apiUpdateCartItemQuantity(id, qty);
      await refreshCart();
    } catch (e) {
      console.error("[CartContext] Update qty failed:", e);
      throw e;
    }
  };

  const removeItem = async (id) => {
    try {
      await apiRemoveFromCart(id);
      await refreshCart();
    } catch (e) {
      console.error("[CartContext] Remove failed:", e);
      throw e;
    }
  };

  const clearGuestCart = () => {
    localStorage.removeItem("guestCart");
  };

  useEffect(() => {
    refreshCart();
  }, []);

  useEffect(() => {
    const handleRefresh = () => refreshCart();
    window.addEventListener("forceRefreshCart", handleRefresh);
    return () => window.removeEventListener("forceRefreshCart", handleRefresh);
  }, []);

  return (
    <CartContext.Provider
      value={{
        cartItems,
        totalQuantity,
        addItem,
        removeItem,
        updateItemQuantity,
        refreshCart,
        clearGuestCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => useContext(CartContext);
