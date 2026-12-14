import React, { Suspense, lazy, useState } from "react";
import { Link } from "react-router-dom";
import Art from "../components/Art.jsx";
import Card from "../components/Card.jsx";
import Carousel from "../components/Carousel.jsx";
import ProductCard from "../components/ProductCard.jsx";
import { money, useShop } from "../shop.jsx";

const Dress3D = lazy(() => import("../components/Dress3D.jsx"));
const SPARE = { name: "Emerald satin", color: "#0B6B43", pattern: "plain", art: "gown" };

export default function Home() {
  const { catalogue } = useShop();
  const fabrics = catalogue.products.filter((p) => p.kind === "fabric");
  const clothes = catalogue.products.filter((p) => p.kind === "clothing");
  const beads = catalogue.products.filter((p) => p.kind === "beads");
  const spinning = clothes.filter((p) => p.photo).slice(0, 12);
  // A different fabric greets visitors each day.
  const today = fabrics.length ? Math.floor(Date.now() / 86400000) % fabrics.length : 0;
  const [picked, setPicked] = useState(today);
  const fabric = fabrics[picked] || SPARE;

  return (
    <>
      <section className="hero">
        <div className="hero-words">
          <h1><span>Choose a fabric.</span> <span>We sew the dream.</span></h1>
          <p>Buy ready-made clothes, fabric and beads, or let us sew it to your measurements.</p>
          <div className="actions">
            <Link className="button" to={fabric.id ? `/sew?fabric=${fabric.id}` : "/sew"}>Sew this for me</Link>
            <Link className="button quiet" to="/shop">Shop ready-made</Link>
          </div>
        </div>
        <div className="fitting">
          <div className="mirror" aria-hidden="true" />
          <Suspense fallback={<div className="stage"><Art item={{ ...fabric, photo: null, art: "gown" }} /></div>}>
            <Dress3D fabric={fabric} />
          </Suspense>
          <p className="wearing" aria-live="polite">
            {picked === today && fabrics.length ? "Today the fairy wears " : "Now wearing "}
            <strong>{fabric.name}</strong>
            {fabric.price ? `, ${money(fabric.price)} a yard` : ""}
          </p>
          <div className="swatches" role="group" aria-label="Try a fabric on the gown">
            {fabrics.map((f, i) => ({ f, i })).filter(({ i }) => (i - today + fabrics.length) % fabrics.length < 7).map(({ f, i }) => (
              <button key={f.id} aria-pressed={i === picked} aria-label={f.name} title={f.name} onClick={() => setPicked(i)}>
                {f.tile ? <img src={f.tile} alt="" /> : <Art item={{ ...f, photo: null, art: "fabric" }} />}
              </button>
            ))}
          </div>
        </div>
      </section>

      {spinning.length > 5 && (
        <section className="spin">
          <h2>Take a turn around the shop</h2>
          <Carousel items={spinning} />
        </section>
      )}

      <section className="ways">
        <div>
          <h2>Ready to wear</h2>
          <p>Choose your size, place the order and we deliver it to you.</p>
          <Link className="button light" to="/shop">See the clothes</Link>
        </div>
        <div>
          <h2>Sewn for you</h2>
          <p>Pick a style and a fabric, send your measurements, and we confirm before we cut.</p>
          <Link className="button light" to="/sew">Start a sewing order</Link>
        </div>
      </section>

      <section className="page">
        <h2>Fresh from the rail</h2>
        <div className="grid">{clothes.slice(0, 8).map((p) => <ProductCard key={p.id} product={p} />)}</div>
      </section>

      <section className="page">
        <h2>Beads for your clothes</h2>
        <div className="grid">{beads.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <p><Link className="button quiet" to="/materials?type=beads">See all beads</Link></p>
      </section>

      <section className="page">
        <h2>Fabrics by the yard</h2>
        <div className="grid">{fabrics.slice(0, 4).map((p) => <ProductCard key={p.id} product={p} />)}</div>
        <p><Link className="button quiet" to="/materials">See all fabrics</Link></p>
      </section>

      <section className="page tint">
        <h2>Styles we sew</h2>
        <div className="rail">
          {catalogue.styles.map((s) => (
            <Card key={s.id} item={s} price={`Sewing from ${money(s.sewingPrice)}`}>
              <Link className="button quiet" to={`/sew?style=${s.id}`}>Choose this style</Link>
            </Card>
          ))}
        </div>
      </section>
    </>
  );
}
