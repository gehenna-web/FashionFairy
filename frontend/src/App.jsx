import React from "react";
import { Link, Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import Home from "./pages/Home.jsx";
import { Clothes, Materials } from "./pages/Catalogue.jsx";
import Sew from "./pages/Sew.jsx";
import Bag from "./pages/Bag.jsx";
import Track from "./pages/Track.jsx";
import { useShop } from "./shop.jsx";

export default function App() {
  const { catalogue, error, reload } = useShop();
  let page;
  if (error) page = <section className="page"><h1>{error}</h1><button className="button" onClick={reload}>Try again</button></section>;
  else if (!catalogue) page = <section className="page loading" aria-busy="true"><p>Opening the fitting room…</p></section>;
  else page = (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/shop" element={<Clothes />} />
      <Route path="/materials" element={<Materials />} />
      <Route path="/sew" element={<Sew />} />
      <Route path="/bag" element={<Bag />} />
      <Route path="/track" element={<Track />} />
      <Route path="*" element={<section className="page"><h1>That page is not here</h1><Link className="button" to="/">Go to the home page</Link></section>} />
    </Routes>
  );
  return <Layout>{page}</Layout>;
}
