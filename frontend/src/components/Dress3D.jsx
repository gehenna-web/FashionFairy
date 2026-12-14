import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import Art from "./Art.jsx";

function fabricTexture({ color, pattern }) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 128;
  const g = canvas.getContext("2d");
  g.fillStyle = color;
  g.fillRect(0, 0, 128, 128);
  g.strokeStyle = g.fillStyle = "rgba(255,255,255,.5)";
  g.lineWidth = 6;
  const circle = (x, y, r, stroke) => { g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); stroke ? g.stroke() : g.fill(); };
  for (const x of [32, 96]) for (const y of [32, 96]) {
    if (pattern === "dots") circle(x, y, 10);
    if (pattern === "ankara") { circle(x, y, 26, true); circle(x, y, 9); }
    if (pattern === "adire") { g.setLineDash([5, 7]); circle(x, y, 22, true); g.setLineDash([]); circle(x, y, 5); }
    if (pattern === "floral") { for (let i = 0; i < 5; i++) circle(x + Math.cos(i * 1.257) * 11, y + Math.sin(i * 1.257) * 11, 7); }
  }
  if (pattern === "stripes") for (let x = 8; x < 128; x += 32) g.fillRect(x, 0, 11, 128);
  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(10, 5);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/** A gown on a dress form with fairy wings. Drag to turn it. */
export default function Dress3D({ fabric }) {
  const host = useRef(null);
  const dress = useRef(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    const element = host.current;
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    } catch {
      setFailed(true);
      return;
    }
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    element.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    camera.position.set(0, 0.35, 9.6);
    camera.lookAt(0, -0.08, 0);
    scene.add(new THREE.HemisphereLight(0xffffff, 0x2f7a57, 1.7));
    const key = new THREE.DirectionalLight(0xffffff, 1.9);
    key.position.set(3, 4, 5);
    const rim = new THREE.DirectionalLight(0xb8f2c9, 1.6);
    rim.position.set(-4, 2, -3);
    scene.add(key, rim);

    const figure = new THREE.Group();
    scene.add(figure);

    // Gown: a surface of revolution whose folds deepen towards the hem.
    const profile = [[1.62, -1.9], [1.34, -1.45], [1.02, -0.9], [0.72, -0.35], [0.47, 0.15], [0.31, 0.52],
      [0.35, 0.72], [0.45, 0.98], [0.47, 1.12], [0.43, 1.24]];
    const curve = new THREE.SplineCurve(profile.map(([r, y]) => new THREE.Vector2(r, y)));
    const geometry = new THREE.LatheGeometry(curve.getPoints(70), 144);
    const position = geometry.attributes.position;
    const base = Float32Array.from(position.array);
    const material = new THREE.MeshPhysicalMaterial({
      side: THREE.DoubleSide, roughness: 0.55, sheen: 1, sheenRoughness: 0.4, sheenColor: new THREE.Color(0x9fe3bb),
    });
    figure.add(new THREE.Mesh(geometry, material));
    dress.current = material;

    const drape = (time) => {
      for (let i = 0; i < position.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1], z = base[i * 3 + 2];
        const angle = Math.atan2(x, z);
        const skirt = Math.max(0, (0.5 - y) / 2.4);
        const fold = 1 + skirt * (0.13 * Math.sin(angle * 13) + 0.05 * Math.sin(angle * 5 + time * 1.6));
        const neckline = y > 1.0 ? (y - 1.0) * 0.45 * (Math.abs(Math.sin(angle)) - 0.5) : 0;
        position.setXYZ(i, x * fold, y + neckline + skirt * skirt * 0.07 * Math.sin(angle * 4 - time * 2.2), z * fold);
      }
      position.needsUpdate = true;
      geometry.computeVertexNormals();
    };

    // Dress form, waist sash and stand.
    const form = new THREE.MeshStandardMaterial({ color: 0xf1ece2, roughness: 0.8 });
    const bust = new THREE.LatheGeometry([[0.4, 1.05], [0.47, 1.3], [0.42, 1.48], [0.14, 1.62], [0.11, 1.84], [0, 1.86]]
      .map(([r, y]) => new THREE.Vector2(r, y)), 48);
    const torso = new THREE.Mesh(bust, form);
    torso.scale.z = 0.72;
    const brass = new THREE.MeshStandardMaterial({ color: 0xcfae62, metalness: 0.75, roughness: 0.3 });
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.1, 24, 16), brass);
    knob.position.y = 1.93;
    const sash = new THREE.Mesh(new THREE.TorusGeometry(0.325, 0.045, 12, 64),
      new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }));
    sash.rotation.x = Math.PI / 2;
    sash.position.y = 0.55;
    figure.add(torso, knob, sash);

    // Fairy wings
    const shape = new THREE.Shape();
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.5, 1.2, 1.7, 1.55, 1.85, 0.9);
    shape.bezierCurveTo(1.95, 0.35, 1.0, 0.05, 0.25, 0);
    shape.bezierCurveTo(1.1, -0.15, 1.35, -0.75, 0.95, -0.95);
    shape.bezierCurveTo(0.55, -1.1, 0.15, -0.5, 0, 0);
    const wingGeometry = new THREE.ShapeGeometry(shape, 32);
    const wingMaterial = new THREE.MeshBasicMaterial({ color: 0x9fe8bd, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false });
    const edge = new THREE.LineBasicMaterial({ color: 0x2fae74 });
    const wings = [1, -1].map((side) => {
      const wing = new THREE.Group();
      wing.add(new THREE.Mesh(wingGeometry, wingMaterial));
      wing.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(shape.getPoints(40)), edge));
      wing.scale.x = side;
      wing.position.set(side * 0.12, 0.95, -0.42);
      figure.add(wing);
      return wing;
    });

    // Fairy dust spiralling around the gown
    const COUNT = 260;
    const dust = new Float32Array(COUNT * 3);
    const dustGeometry = new THREE.BufferGeometry();
    dustGeometry.setAttribute("position", new THREE.BufferAttribute(dust, 3));
    const dot = document.createElement("canvas");
    dot.width = dot.height = 32;
    const d = dot.getContext("2d");
    const glow = d.createRadialGradient(16, 16, 0, 16, 16, 16);
    glow.addColorStop(0, "rgba(255,255,255,1)");
    glow.addColorStop(0.35, "rgba(94,214,148,.95)");
    glow.addColorStop(1, "rgba(94,214,148,0)");
    d.fillStyle = glow;
    d.fillRect(0, 0, 32, 32);
    const dustMaterial = new THREE.PointsMaterial({ size: 0.1, map: new THREE.CanvasTexture(dot), transparent: true, depthWrite: false });
    scene.add(new THREE.Points(dustGeometry, dustMaterial));
    const sprinkle = (time) => {
      for (let i = 0; i < COUNT; i++) {
        const t = (i / COUNT + time * 0.025) % 1;
        const angle = t * Math.PI * 9 + i * 0.13 + time * 0.2;
        const radius = 2.0 - t * 1.15 + Math.sin(i * 7.3) * 0.18;
        dust.set([Math.cos(angle) * radius, -2 + t * 4.3 + Math.sin(i * 3.1) * 0.12, Math.sin(angle) * radius], i * 3);
      }
      dustGeometry.attributes.position.needsUpdate = true;
    };

    let turn = -0.35, speed = 0.004, dragging = null, frame = 0, visible = true;
    const down = (e) => { dragging = e.clientX; element.setPointerCapture(e.pointerId); };
    const move = (e) => {
      if (dragging === null) return;
      speed = (e.clientX - dragging) * 0.008;
      turn += speed;
      dragging = e.clientX;
      if (calm) render(0);
    };
    const up = () => { dragging = null; };
    element.addEventListener("pointerdown", down);
    element.addEventListener("pointermove", move);
    element.addEventListener("pointerup", up);
    element.addEventListener("pointercancel", up);

    function render(time) {
      drape(time);
      sprinkle(time);
      figure.rotation.y = turn;
      wings[0].rotation.y = -0.25 - Math.sin(time * 2.4) * 0.3;
      wings[1].rotation.y = 0.25 + Math.sin(time * 2.4) * 0.3;
      renderer.render(scene, camera);
    }
    const loop = (ms) => {
      frame = requestAnimationFrame(loop);
      if (!visible) return;
      if (dragging === null) {
        speed += (0.004 - speed) * 0.03;
        turn += speed;
      }
      render(ms / 1000);
    };

    const resize = () => {
      const { clientWidth: w, clientHeight: h } = element;
      renderer.setSize(w, h);
      camera.aspect = w / h;
      camera.position.z = camera.aspect < 0.85 ? 9.6 * (0.85 / camera.aspect) : 9.6;
      camera.updateProjectionMatrix();
      render(0);
    };
    const sizes = new ResizeObserver(resize);
    sizes.observe(element);
    const sight = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    sight.observe(element);
    resize();
    dress.current.needsRedraw = () => render(0);
    if (!calm) frame = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(frame);
      sizes.disconnect();
      sight.disconnect();
      element.removeEventListener("pointerdown", down);
      element.removeEventListener("pointermove", move);
      element.removeEventListener("pointerup", up);
      element.removeEventListener("pointercancel", up);
      scene.traverse((object) => { object.geometry?.dispose(); object.material?.map?.dispose(); object.material?.dispose(); });
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, []);

  useEffect(() => {
    const material = dress.current;
    if (!material) return;
    let stale = false;
    const wear = (texture) => {
      material.map?.dispose();
      material.map = texture;
      material.needsUpdate = true;
      material.needsRedraw?.();
    };
    if (!fabric.tile) wear(fabricTexture(fabric));
    else new THREE.TextureLoader().load(fabric.tile, (texture) => {
      if (stale) return texture.dispose();
      texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
      texture.repeat.set(5, 2.5);
      texture.colorSpace = THREE.SRGBColorSpace;
      wear(texture);
    }, undefined, () => wear(fabricTexture(fabric)));
    return () => { stale = true; };
  }, [fabric]);

  if (failed) return <div className="stage"><Art item={{ ...fabric, photo: null, art: "gown" }} /></div>;
  return <div className="stage" ref={host} role="img" aria-label={`A gown in ${fabric.name}. Drag to turn it.`} />;
}
