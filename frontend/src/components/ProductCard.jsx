import React, { useState } from "react";
import { Link } from "react-router-dom";
import Card from "./Card.jsx";
import { money, useShop } from "../shop.jsx";

export default function ProductCard({ product }) {
  const { add } = useShop();
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : "");
  const [ask, setAsk] = useState(false);
  const soldOut = product.stock < 1;

  const put = () => {
    if (product.sizes.length && !size) return setAsk(true);
    add(product, size);
  };

  return (
    <Card item={product} price={`${money(product.price)}${product.unit === "piece" ? "" : ` per ${product.unit}`}`}>
      {product.sizes.length > 0 && (
        <div className="sizes" role="group" aria-label={`Size for ${product.name}`}>
          {product.sizes.map((s) => (
            <button key={s} type="button" aria-pressed={size === s} onClick={() => { setSize(s); setAsk(false); }}>{s}</button>
          ))}
        </div>
      )}
      {ask && <p className="problem" role="alert">Choose a size first.</p>}
      <div className="actions">
        <button className="button" onClick={put} disabled={soldOut}>
          {soldOut ? "Sold out" : product.kind === "fabric" ? "Add a yard to bag" : "Add to bag"}
        </button>
        {product.kind === "fabric" && !soldOut && <Link to={`/sew?fabric=${product.id}`}>Sew with this</Link>}
      </div>
    </Card>
  );
}
