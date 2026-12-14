import React, { useEffect } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { useShop, whatsappLink } from "../shop.jsx";

export function Logo() {
  return (
    <Link to="/" className="logo" aria-label="Fashion Fairy home">
      <img src={import.meta.env.BASE_URL + "logo-mark.svg"} alt="" width="46" height="46" />
      <span>Fashion Fairy</span>
    </Link>
  );
}

function CustomerCare() {
  const { catalogue, notify } = useShop();
  const link = whatsappLink(catalogue?.settings.whatsapp, "Hello Fashion Fairy, I need some help please.");
  const inside = (
    <>
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round">
        <path d="M4 20l1.3-4A8.5 8.5 0 1 1 8 18.800z" />
        <path d="M9 8.500c0 3.500 3 6.500 6.500 6.500l1-1.600-2.300-1.100-1 1c-1.300-.5-2.500-1.700-3-3l1-1-1.100-2.300z" fill="currentColor" stroke="none" />
      </svg>
      <span>Customer care</span>
    </>
  );
  return link
    ? <a className="care" href={link} target="_blank" rel="noopener noreferrer">{inside}</a>
    : <button className="care" onClick={() => notify("Our WhatsApp number is coming soon.")}>{inside}</button>;
}

export default function Layout({ children }) {
  const { count, toast, catalogue } = useShop();
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);

  return (
    <>
      <a className="skip" href="#main">Skip to content</a>
      <header>
        <Logo />
        <nav aria-label="Main">
          <NavLink to="/shop">Clothes</NavLink>
          <NavLink to="/materials">Materials</NavLink>
          <NavLink to="/sew">Sew for me</NavLink>
          <NavLink to="/track">My order</NavLink>
          <NavLink to="/bag" className="bag-link">Bag <b key={count}>{count}</b></NavLink>
        </nav>
      </header>
      <main id="main">{children}</main>
      <footer>
        <Logo />
        <p>Ready-made clothes, fabrics, beads, accessories and sewing to your measurements.</p>
        {catalogue?.settings.pickupAddress && <p>Pick up at {catalogue.settings.pickupAddress}</p>}
      </footer>
      <CustomerCare />
      <div className="toast" role="status">{toast && <span>{toast}</span>}</div>
    </>
  );
}
