import React from "react";
import { Link } from "react-router-dom";
import { money } from "../shop.jsx";

/** A ring of clothes turning in 3D. It pauses while you look. */
export default function Carousel({ items }) {
  const angle = 360 / items.length;
  return (
    <div className="carousel" style={{ "--count": items.length }}>
      <div className="ring">
        {items.map((item, i) => (
          <Link key={item.id} to="/shop" style={{ transform: `rotateY(${i * angle}deg) translateZ(var(--radius))` }}>
            <img src={item.photo} alt={item.name} loading="lazy" />
            <span>{money(item.price)}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
