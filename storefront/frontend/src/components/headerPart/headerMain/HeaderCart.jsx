// storefront\frontend\src\components\headerPart\headerMain\HeaderCart.jsx

import { useCart } from "../../../context/CartContext";
import "../../../css/components/_cart-controls.css";
import { Link } from "react-router-dom";
import {
  apiUpdateCartItemQuantity,
  apiRemoveFromCart,
} from "../../../services/cartApiClient";

export default function HeaderCart() {
  const { cartItems, totalQuantity, refreshCart } = useCart();

  const subtotal = cartItems.reduce(
    (sum, item) => sum + (item.price?.totalPrice || 0),
    0
  );

  const removeItem = async (id, refreshCart) => {
    await apiRemoveFromCart(id);
    await refreshCart();
  };

  const isEmpty = cartItems.length === 0;

  // Handlers for increment/decrement buttons
  const handleIncrement = async (id) => {
    const current = cartItems.find((x) => x.id === id);
    if (!current) {
      console.warn("[CartUI] Item not found:", id);
      return;
    }

    const newQty = Number(current.quantity) + 1;
    console.log("[CartUI] Set quantity →", {
      id,
      prev: current.quantity,
      next: newQty,
    });

    await apiUpdateCartItemQuantity(id, newQty);
    await refreshCart();

    console.log("[CartUI] ✅ Quantity incremented →", newQty);
  };

  // Decrement handler with removal if quantity goes below 1
  const handleDecrement = async (id) => {
    const current = cartItems.find((x) => x.id === id);
    if (!current) {
      console.warn("[CartUI] Item not found:", id);
      return;
    }

    const newQty = Number(current.quantity) - 1;
    console.log("[CartUI] Set quantity →", {
      id,
      prev: current.quantity,
      next: newQty,
    });

    if (newQty >= 1) {
      await apiUpdateCartItemQuantity(id, newQty);
      await refreshCart();
    } else {
      await removeItem(id, refreshCart);
      console.log("[CartUI] Item removed →", id);
    }
  };

  return (
    <div className="dropdown">
      {/* ✅ Accessibility fix: use button instead of anchor without href */}
      <a
        type="button"
        className="dropdown-toggle"
        data-toggle="dropdown"
        aria-expanded="true"
        aria-haspopup="true"
      >
        <i className="fa fa-shopping-cart"></i>
        <span>Your Cart</span>
        <div className="qty">{totalQuantity}</div>
      </a>

      <div className="cart-dropdown" onClick={(e) => e.stopPropagation()}>
        {isEmpty ? (
          <div
            className="cart-empty-message"
            style={{ padding: "32px 0", textAlign: "center", color: "#888" }}
          >
            <i
              className="fa fa-shopping-cart"
              style={{ fontSize: 32, marginBottom: 8, color: "#bbb" }}
            ></i>
            <div style={{ fontWeight: 500, fontSize: 16, marginTop: 8 }}>
              Your cart is empty
            </div>
            <div style={{ fontSize: 13, color: "#aaa", marginTop: 4 }}>
              Add products to see them here
            </div>
          </div>
        ) : (
          <>
            <div className="cart-list">
              {cartItems.map((item) => (
                <div className="product-widget" key={item.id}>
                  <div className="product-img">
                    {item.cover?.url ? (
                      <img src={item.cover.url} alt={item.label} />
                    ) : (
                      <div
                        style={{ width: 60, height: 60, background: "#eee" }}
                      ></div>
                    )}
                  </div>
                  <div className="product-body">
                    <h3 className="product-name">
                      {/* ✅ Avoid hash anchors; replace with span or a real Link */}
                      <span>{item.label}</span>
                    </h3>
                    <h4
                      className="product-price"
                      style={{
                        display: "flex",
                        alignItems: "center",
                        gap: "8px",
                      }}
                    >
                      <div className="qty-control">
                        <button
                          className="qty-btn"
                          title="Decrease"
                          onClick={() => handleDecrement(item.id)}
                        >
                          –
                        </button>
                        <span className="qty">{item.quantity}x</span>
                        <button
                          className="qty-btn"
                          title="Increase"
                          onClick={() => handleIncrement(item.id)}
                        >
                          +
                        </button>
                      </div>
                      {item.price?.unitPrice?.toFixed(2)} €
                    </h4>
                  </div>
                  <button
                    className="delete"
                    onClick={async () => {
                      await removeItem(item.id, refreshCart);
                    }}
                  >
                    <i className="fa fa-close"></i>
                  </button>
                </div>
              ))}
            </div>
            <div className="cart-summary">
              <small>{totalQuantity} Item(s) selected</small>
              <h5>SUBTOTAL: €{subtotal.toFixed(2)}</h5>
            </div>
            <div className="cart-btns">
              <Link to="#">View Cart</Link>
              <Link to="/checkout">
                Checkout <i className="fa fa-arrow-circle-right"></i>
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
