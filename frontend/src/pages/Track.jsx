import React, { useState } from "react";
import { Field } from "../components/Details.jsx";
import { api, money } from "../shop.jsx";

export default function Track() {
  const [form, set] = useState({});
  const [order, setOrder] = useState(null);
  const [error, setError] = useState("");

  const look = async (e) => {
    e.preventDefault();
    setError("");
    setOrder(null);
    try { setOrder(await api("orders/track/", form)); } catch (problem) { setError(problem.message); }
  };

  const steps = order && [
    ["new", "Received"], ["confirmed", "Confirmed"], ...(order.kind === "sew" ? [["sewing", "Being sewn"]] : []),
    ["ready", "Ready"], ...(order.method === "delivery" ? [["sent", "On the way"]] : []),
    ["done", order.method === "delivery" ? "Delivered" : "Picked up"],
  ];
  const at = steps ? steps.findIndex(([key]) => key === order.status) : -1;

  return (
    <section className="page narrow">
      <h1>Follow my order</h1>
      <form onSubmit={look}>
        <div className="row">
          <Field label="Order code" name="code" form={form} set={set} required placeholder="FF-XXXXXXXX" />
          <Field label="Phone number used" name="phone" form={form} set={set} required type="tel" />
        </div>
        <button className="button">Show my order</button>
      </form>
      {error && <p className="problem" role="alert">{error}</p>}
      {order && (
        <div role="status">
          <h2>{order.code}</h2>
          {order.status === "cancelled"
            ? <p className="problem">This order was cancelled. Tap Customer care if you have a question.</p>
            : <ol className="tape">{steps.map(([key, label], i) => <li key={key} className={i <= at ? "done" : ""} aria-current={i === at ? "step" : undefined}>{label}</li>)}</ol>}
          <p>{order.kind === "sew" ? `${order.style}${order.fabric ? ` in ${order.fabric}` : " with your material"}` : order.items.map((i) => `${i.quantity} × ${i.name}`).join(", ")}</p>
          <p className="price">Total: {money(order.total)}</p>
        </div>
      )}
    </section>
  );
}
