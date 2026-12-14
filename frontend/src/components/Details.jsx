import React from "react";
import { Link } from "react-router-dom";
import { money, useShop, whatsappLink } from "../shop.jsx";

export function Field({ label, name, form, set, area, ...rest }) {
  const Input = area ? "textarea" : "input";
  return (
    <label>
      <span>{label}</span>
      <Input name={name} value={form[name] || ""} onChange={(e) => set({ ...form, [name]: e.target.value })} {...rest} />
    </label>
  );
}

export function ContactFields({ form, set }) {
  const { catalogue } = useShop();
  const { deliveryFee, pickupAddress } = catalogue.settings;
  return (
    <>
      <div className="row">
        <Field label="Your name" name="name" form={form} set={set} required maxLength="80" autoComplete="name" />
        <Field label="WhatsApp / phone number" name="phone" form={form} set={set} required type="tel" maxLength="20" autoComplete="tel" />
      </div>
      <fieldset className="choices">
        <legend>How should you get it?</legend>
        <label><input type="radio" name="method" checked={form.method === "delivery"} onChange={() => set({ ...form, method: "delivery" })} />
          Deliver to me ({money(deliveryFee)})</label>
        <label><input type="radio" name="method" checked={form.method === "pickup"} onChange={() => set({ ...form, method: "pickup" })} />
          I will pick up{pickupAddress ? ` at ${pickupAddress}` : ""}</label>
      </fieldset>
      {form.method === "delivery" && <Field label="Delivery address" name="address" form={form} set={set} required maxLength="240" autoComplete="street-address" />}
    </>
  );
}

export function Placed({ order }) {
  const { catalogue } = useShop();
  const what = order.kind === "sew"
    ? `${order.style} sewn for me${order.fabric ? ` in ${order.yards} yards of ${order.fabric}` : " with my own material"}`
    : order.items.map((i) => `${i.quantity} × ${i.name}${i.size ? ` (${i.size})` : ""}`).join(", ");
  const link = whatsappLink(catalogue.settings.whatsapp,
    `Hello Fashion Fairy, I placed order ${order.code}: ${what}. Total ${money(order.total)}. My name is ${order.name}.`);
  return (
    <section className="page narrow placed" role="status">
      <h1>Order received</h1>
      <p>Your order code is</p>
      <p className="code">{order.code}</p>
      <p>Keep it. You need the code and your phone number to follow your order. We will confirm it before {order.kind === "sew" ? "we start sewing" : "we send it"}.</p>
      <p className="price">Total: {money(order.total)}</p>
      <div className="actions">
        {link && <a className="button" href={link} target="_blank" rel="noopener noreferrer">Send this order on WhatsApp</a>}
        <Link className="button quiet" to="/track">Follow my order</Link>
      </div>
    </section>
  );
}
