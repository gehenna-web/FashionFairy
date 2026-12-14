import React from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "@fontsource/bodoni-moda/500.css";
import "@fontsource/bodoni-moda/700.css";
import "@fontsource/bodoni-moda/500-italic.css";
import "@fontsource/figtree/400.css";
import "@fontsource/figtree/600.css";
import App from "./App.jsx";
import { ShopProvider } from "./shop.jsx";
import "./styles.css";

createRoot(document.getElementById("root")).render(
  <BrowserRouter>
    <ShopProvider>
      <App />
    </ShopProvider>
  </BrowserRouter>
);
