// storefront\backend\routes\cartRoutes.js
import express from "express";
import { ensureContextToken } from "../middlewares/contextToken.js";
import {
  getCart,
  addItemToCart,
  removeItemFromCart,
  clearCart,
} from "../services/cartService.js";

const router = express.Router();

// ───────────────────────── Get Cart
router.get("/cart", ensureContextToken, async (req, res, next) => {
  try {
    const token = req.contextToken;
    const cart = await getCart(token);

    res.set("sw-context-token", token);
    res.cookie("sw-context-token", token, {
      httpOnly: true,
      sameSite: "Lax",
      secure: false,
    });

    res.json(cart);
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── Add or Update Cart Line Items
router.post("/cart/line-item", ensureContextToken, async (req, res, next) => {
  try {
    const token = req.contextToken;
    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    if (!items.length) {
      return res.status(400).json({ message: "items[] required" });
    }

    // Pass each item directly to the service (service decides add vs update)
    for (const it of items) {
      await addItemToCart(token, it, it.quantity);
    }

    const cart = await getCart(token);
    res.set("sw-context-token", token);
    res.status(201).json(cart);
  } catch (err) {
    next(err);
  }
});

// ───────────────────────── Delete Cart Item
router.post(
  "/cart/line-item/delete",
  ensureContextToken,
  async (req, res, next) => {
    try {
      const token = req.contextToken;
      const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
      if (!ids.length) {
        return res.status(400).json({ message: "ids[] required" });
      }

      for (const id of ids) {
        await removeItemFromCart(token, id);
      }

      const cart = await getCart(token);
      res.set("sw-context-token", token);
      res.json(cart);
    } catch (err) {
      next(err);
    }
  }
);

// ───────────────────────── Clear Whole Cart
router.delete("/cart", ensureContextToken, async (req, res, next) => {
  try {
    const token = req.contextToken;
    await clearCart(token);
    const cart = await getCart(token); // return empty/new cart
    res.set("sw-context-token", token);
    res.json(cart);
  } catch (err) {
    next(err);
  }
});

export default router;
