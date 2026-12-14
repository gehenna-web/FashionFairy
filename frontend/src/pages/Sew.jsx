import React, { useState } from "react";
import { useSearchParams } from "react-router-dom";
import Art from "../components/Art.jsx";
import { ContactFields, Field, Placed } from "../components/Details.jsx";
import { api, money, useShop } from "../shop.jsx";

export default function Sew() {
  const { catalogue, reload } = useShop();
  const [query] = useSearchParams();
  const { styles, settings } = catalogue;
  const fabrics = catalogue.products.filter((p) => p.kind === "fabric" && p.stock > 0);
  const [styleId, setStyle] = useState(Number(query.get("style")) || null);
  const [fabricId, setFabric] = useState(Number(query.get("fabric")) || null);
  const [extra, setExtra] = useState(0);
  const [form, set] = useState({ method: "delivery" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [order, setOrder] = useState(null);

  if (order) return <Placed order={order} />;

  const style = styles.find((s) => s.id === styleId);
  const fabric = fabrics.find((f) => f.id === fabricId);
  const yards = style ? style.yards + extra : 0;
  const total = style
    ? style.sewingPrice + (fabric ? fabric.price * yards : 0) + (form.method === "delivery" ? settings.deliveryFee : 0)
    : 0;
  const short = fabric && style && yards > fabric.stock;

  const send = async (e) => {
    e.preventDefault();
    if (!style) return setError("Choose a style first.");
    setBusy(true);
    setError("");
    try {
      setOrder(await api("orders/", { ...form, kind: "sew", style: style.id, fabric: fabric?.id || null, yards }));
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
      <h1>Sew for me</h1>
      <p className="intro">We check your order and confirm it before we cut any fabric.</p>
      <form onSubmit={send}>
        <h2 className="step">1. Choose a style</h2>
        <div className="picks">
          {styles.map((s) => (
            <button type="button" key={s.id} aria-pressed={s.id === styleId} onClick={() => { setStyle(s.id); setExtra(0); }}>
              <Art item={s} /><strong>{s.name}</strong><span>Sewing {money(s.sewingPrice)}</span>
            </button>
          ))}
        </div>

        <h2 className="step">2. Choose the material</h2>
        <div className="picks small">
          <button type="button" aria-pressed={!fabric} onClick={() => setFabric(null)}>
            <span className="own" aria-hidden="true">✂</span><strong>I have my own</strong><span>Bring or send it</span>
          </button>
          {fabrics.map((f) => (
            <button type="button" key={f.id} aria-pressed={f.id === fabricId} onClick={() => setFabric(f.id)}>
              <Art item={f} /><strong>{f.name}</strong><span>{money(f.price)} a yard</span>
            </button>
          ))}
        </div>
        {fabric && style && (
          <p className="yards">
            {yards} yards of {fabric.name}
            <button type="button" aria-label="One yard less" disabled={extra <= 0} onClick={() => setExtra(extra - 1)}>−</button>
            <button type="button" aria-label="One yard more" disabled={yards >= Math.min(50, fabric.stock)} onClick={() => setExtra(extra + 1)}>+</button>
          </p>
        )}
        {short && <p className="problem">We have only {fabric.stock} yards of this. Choose another material.</p>}

        <h2 className="step">3. Your measurements, in inches</h2>
        <p>Leave them empty if you want us to measure you.</p>
        <div className="row five">
          {["bust", "waist", "hips", "shoulder", "length"].map((key) => (
            <Field key={key} label={key[0].toUpperCase() + key.slice(1)} name={key} form={form} set={set} inputMode="decimal" maxLength="10" />
          ))}
        </div>
        <Field label="Anything else we should know?" name="note" form={form} set={set} area rows="3" maxLength="600" />

        <h2 className="step">4. Your details</h2>
        <ContactFields form={form} set={set} />

        <div className="total">
          <span>{style ? `${style.name}: ${money(total)}` : "Choose a style to see the price"}</span>
          <button className="button" disabled={busy || short}>{busy ? "Sending…" : "Place sewing order"}</button>
        </div>
        {error && <p className="problem" role="alert">{error}</p>}
      </form>
    </section>
  );
}
