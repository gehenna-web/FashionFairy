import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

const Shop = createContext(null);
export const useShop = () => useContext(Shop);

export const money = (n) => "₦" + Number(n).toLocaleString("en-NG", { maximumFractionDigits: 2 });

export async function api(path, body) {
  const response = await fetch("/api/" + path, body
    ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) }
    : undefined);
  const data = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(data.error || "Something went wrong. Please try again.");
  return data;
}

export function whatsappLink(number, message) {
  return number ? `https://wa.me/${number}?text=${encodeURIComponent(message)}` : null;
}

const readBag = () => {
  try {
    const bag = JSON.parse(localStorage.getItem("ff-bag"));
    return Array.isArray(bag) ? bag : [];
  } catch {
    return [];
  }
};

export function ShopProvider({ children }) {
  const [catalogue, setCatalogue] = useState(null);
  const [error, setError] = useState("");
  const [bag, setBag] = useState(readBag);
  const [toast, setToast] = useState("");

  const load = useCallback(() => {
    setError("");
    api("catalogue/").then(setCatalogue).catch(() => setError("The shop could not load. Check your connection."));
  }, []);
  useEffect(load, [load]);

  useEffect(() => {
    try { localStorage.setItem("ff-bag", JSON.stringify(bag)); } catch { /* private window */ }
  }, [bag]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 3200);
    return () => clearTimeout(timer);
  }, [toast]);

  // Keep only lines that still exist in the shop.
  const lines = catalogue
    ? bag.map((line) => ({ ...line, product: catalogue.products.find((p) => p.id === line.id) }))
        .filter((line) => line.product)
    : [];

  const add = (product, size = "") => {
    const found = bag.find((l) => l.id === product.id && l.size === size);
    const already = bag.filter((l) => l.id === product.id).reduce((n, l) => n + l.quantity, 0);
    if (already >= product.stock) return setToast(`That is all the ${product.name} we have.`);
    setBag(found
      ? bag.map((l) => (l === found ? { ...l, quantity: l.quantity + 1 } : l))
      : [...bag, { id: product.id, size, quantity: 1 }]);
    setToast(`Added ${product.name} to your bag`);
  };

  const change = (id, size, quantity) =>
    setBag((current) => quantity < 1
      ? current.filter((l) => !(l.id === id && l.size === size))
      : current.map((l) => (l.id === id && l.size === size ? { ...l, quantity } : l)));

  const value = {
    catalogue, error, reload: load, lines, add, change, clear: () => setBag([]),
    count: lines.reduce((n, l) => n + l.quantity, 0), toast, notify: setToast,
  };
  return <Shop.Provider value={value}>{children}</Shop.Provider>;
}
