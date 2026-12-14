import React from "react";
import Art from "./Art.jsx";

// Tilts towards the pointer like a swing tag held in the hand.
export function Tilt({ children, className = "" }) {
  const move = (e) => {
    if (e.pointerType !== "mouse") return;
    const box = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--ry", `${((e.clientX - box.left) / box.width - 0.5) * 14}deg`);
    e.currentTarget.style.setProperty("--rx", `${(0.5 - (e.clientY - box.top) / box.height) * 10}deg`);
  };
  const leave = (e) => {
    e.currentTarget.style.setProperty("--rx", "0deg");
    e.currentTarget.style.setProperty("--ry", "0deg");
  };
  return <article className={`tilt ${className}`} onPointerMove={move} onPointerLeave={leave}>{children}</article>;
}

export default function Card({ item, price, children }) {
  return (
    <Tilt className="card">
      <div className="window"><Art item={item} /></div>
      <h3>{item.name}</h3>
      <p>{item.description}</p>
      <p className="price">{price}</p>
      {children}
    </Tilt>
  );
}
