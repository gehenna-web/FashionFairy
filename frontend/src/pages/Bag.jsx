import React, { useState } from "react";
import { Link } from "react-router-dom";
import Art from "../components/Art.jsx";
import { ContactFields, Field, Placed } from "../components/Details.jsx";
import { api, money, useShop } from "../shop.jsx";

export default function Bag() {
  const { lines, change, clear, catalogue, reload } = useShop();
  const [form, set] = useState({ method: "delivery" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  if (order) return <Placed order={order} />;
  if (!lines.length) return (
    <section className="page narrow">
      <h1>Your bag is empty</h1>
      <p>Add clothes, fabric or accessories and they will wait for you here.</p>
      <div className="actions"><Link className="button" to="/shop">Shop clothes</Link><Link className="button quiet" to="/materials">Shop materials</Link></div>
    </section>
  );

  const items = lines.reduce((sum, l) => sum + l.product.price * l.quantity, 0);
  const total = items + (form.method === "delivery" ? catalogue.settings.deliveryFee : 0);

  const send = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const placed = await api("orders/", { ...form, kind: "buy", items: lines.map(({ id, size, quantity }) => ({ id, size, quantity })) });
      setOrder(placed);
      clear();
      window.scrollTo(0, 0);
      reload();
    } catch (problem) {
      setError(problem.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="page narrow">
      <h1>Your bag</h1>
      <ul className="lines">
        {lines.map(({ id, size, quantity, product }) => (
          <li key={id + size}>
            <Art item={product} />
            <div>
              <strong>{product.name}</strong>
              <span>{size && `Size ${size}, `}{money(product.price)} a {product.unit}</span>
            </div>
            <div className="quantity">
              <button aria-label={`Less ${product.name}`} onClick={() => change(id, size, quantity - 1)}>−</button>
              <span>{quantity}</span>
              <button aria-label={`More ${product.name}`} disabled={quantity >= product.stock} onClick={() => change(id, size, quantity + 1)}>+</button>
            </div>
            <b>{money(product.price * quantity)}</b>
          </li>
        ))}
      </ul>
      <form onSubmit={send}>
        <ContactFields form={form} set={set} />
        <Field label="Note for us (optional)" name="note" form={form} set={set} area rows="3" maxLength="600" />
        <div className="total">
          <span>Total: {money(total)}</span>
          <button className="button" disabled={busy}>{busy ? "Sending…" : "Place order"}</button>
        </div>
        <p>No payment is taken on this site. We confirm your order and arrange payment with you.</p>
        {error && <p className="problem" role="alert">{error}</p>}
      </form>
    </section>
  );
}
