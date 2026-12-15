import "server-only";
import { demoCart } from "./demo";
import type { CartBackend } from "./types";
import { wooCart } from "./woo";

/**
 * Picks the cart implementation.
 * - default: local demo cart (cookie). Safe with the live catalogue.
 * - WC_ALLOW_CART_WRITES=true: real Store API cart on the WooCommerce site (WC_STORE_URL).
 */
export function cartBackend(): CartBackend {
  if (process.env.WC_ALLOW_CART_WRITES !== "true") return demoCart;
  return wooCart;
}

export * from "./types";
