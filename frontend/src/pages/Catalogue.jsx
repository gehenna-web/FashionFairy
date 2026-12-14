import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import ProductCard from "../components/ProductCard.jsx";
import { useShop } from "../shop.jsx";

function Chips({ label, options, value, onChange }) {
  return (
    <div className="tabs" role="group" aria-label={label}>
      {options.map(([key, text]) => <button key={key} aria-pressed={value === key} onClick={() => onChange(key)}>{text}</button>)}
    </div>
  );
}

function Listing({ title, intro, items, children }) {
  return (
    <section className="page">
      <h1>{title}</h1>
      <p className="intro">{intro}</p>
      {children}
      {items.length
        ? <div className="grid">{items.map((p) => <ProductCard key={p.id} product={p} />)}</div>
        : <p>Nothing here yet. Tap Customer care to ask what is coming.</p>}
    </section>
  );
}

export function Clothes() {
  const { catalogue } = useShop();
  const all = catalogue.products.filter((p) => p.kind === "clothing");
  const categories = [...new Set(all.map((p) => p.category).filter(Boolean))];
  const [category, setCategory] = useState("");
  return (
    <Listing title="Ready-made clothes" intro="Sewn and ready. We deliver, or you pick up."
      items={category ? all.filter((p) => p.category === category) : all}>
      <Chips label="Kind of clothing" value={category} onChange={setCategory}
        options={[["", "All"], ...categories.map((c) => [c, c])]} />
    </Listing>
  );
}

const MATERIALS = {
  fabric: ["Unsewn fabric", "Buy by the yard, or have us sew it for you."],
  beads: ["Beads", "Beads to decorate clothes or make matching jewellery."],
  accessory: ["Accessories", "The finishing touches for your own sewing."],
};

export function Materials() {
  const { catalogue } = useShop();
  const [query, setQuery] = useSearchParams();
  const kind = MATERIALS[query.get("type")] ? query.get("type") : "fabric";
  return (
    <Listing title="Materials and beads" intro={MATERIALS[kind][1]} items={catalogue.products.filter((p) => p.kind === kind)}>
      <Chips label="Type of material" value={kind} onChange={(key) => setQuery({ type: key }, { replace: true })}
        options={Object.entries(MATERIALS).map(([key, [text]]) => [key, text])} />
    </Listing>
  );
}
