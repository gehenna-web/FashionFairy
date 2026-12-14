import React, { useId } from "react";

// Original line drawings used until the owner uploads real photos.
function Pattern({ id, pattern, color }) {
  const light = "rgba(255,255,255,.55)";
  const marks = {
    dots: <circle cx="10" cy="10" r="3.2" fill={light} />,
    stripes: <rect x="7" width="5" height="20" fill={light} />,
    ankara: <><circle cx="10" cy="10" r="8" fill="none" stroke={light} strokeWidth="2.4" /><circle cx="10" cy="10" r="3" fill="#b8f2c9" /></>,
    adire: <><circle cx="10" cy="10" r="7" fill="none" stroke={light} strokeDasharray="2 3" strokeWidth="1.8" /><circle cx="10" cy="10" r="2" fill={light} /></>,
    floral: <>{[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="10" cy="6" rx="2.2" ry="4" fill={light} transform={`rotate(${a} 10 10)`} />)}<circle cx="10" cy="10" r="1.8" fill="#0e2a1e" /></>,
    plain: null,
  };
  return (
    <pattern id={id} width="20" height="20" patternUnits="userSpaceOnUse">
      <rect width="20" height="20" fill={color} />
      {marks[pattern]}
    </pattern>
  );
}

const SHAPES = {
  gown: <><path d="M82 52 Q92 62 100 52 Q108 62 118 52 L114 104 Q160 170 176 224 Q100 244 24 224 Q40 170 86 104Z" /></>,
  aline: <path d="M76 46 L90 46 Q100 62 110 46 L124 46 L122 100 L152 200 Q100 214 48 200 L78 100Z" />,
  mermaid: <path d="M80 42 Q90 52 100 42 Q110 52 120 42 L116 96 Q126 130 114 172 Q140 200 156 228 Q100 242 44 228 Q60 200 86 172 Q74 130 84 96Z" />,
  kaftan: <path d="M82 36 Q100 54 118 36 L176 74 L164 120 L138 104 L148 222 Q100 234 52 222 L62 104 L36 120 L24 74Z" />,
  twopiece: <><path d="M80 40 Q100 56 120 40 L142 62 L128 74 L120 66 L118 100 L134 122 Q100 132 66 122 L82 100 L80 66 L72 74 L58 62Z" /><path d="M76 132 Q100 140 124 132 L146 224 Q100 238 54 224Z" /></>,
  jumpsuit: <path d="M80 36 L90 36 Q100 56 110 36 L120 36 L118 108 L124 116 L140 228 L108 230 L100 150 L92 230 L60 228 L76 116 L82 108Z" />,
  shirt: <path d="M78 48 L100 66 L122 48 L168 76 L152 112 L134 102 L136 196 Q100 204 64 196 L66 102 L48 112 L32 76Z" />,
  fabric: <><path d="M38 62 L150 62 L150 196 Q120 182 96 200 Q70 218 38 196Z" /><ellipse cx="94" cy="62" rx="56" ry="15" /></>,
};

export default function Art({ item, className = "" }) {
  const uid = "p" + useId().replace(/:/g, "");
  if (item.photo) return <img className={`art ${className}`} src={item.photo} alt={item.name} loading="lazy" />;
  const fill = `url(#${uid})`;
  const c = item.color;
  let drawing = SHAPES[item.art] ? <g fill={fill} stroke="#06331f" strokeWidth="1.5" strokeLinejoin="round">{SHAPES[item.art]}</g> : null;
  if (item.art === "buttons") drawing = [[72, 90, 30], [132, 116, 24], [88, 164, 36]].map(([x, y, r]) => (
    <g key={y}><circle cx={x} cy={y} r={r} fill={c} /><circle cx={x} cy={y} r={r - 7} fill="none" stroke="#fff" opacity=".5" />
      {[-5, 5].map((d) => <circle key={d} cx={x + d} cy={y} r="3" fill="#fff" />)}</g>));
  if (item.art === "beads") drawing = Array.from({ length: 22 }, (_, i) => (
    <circle key={i} cx={100 + Math.cos(i * 2.4) * (12 + i * 3)} cy={130 + Math.sin(i * 2.4) * (12 + i * 3)} r={6 + (i % 4) * 2} fill={i % 3 ? c : "#9fe3bb"} />));
  if (item.art === "lace") drawing = <g fill="none" stroke={c} strokeWidth="4">{[80, 130, 180].map((y) => (
    <g key={y}><path d={`M25 ${y - 16} H175`} />{[0, 1, 2, 3, 4].map((i) => <g key={i}><path d={`M${25 + i * 30} ${y - 16} q15 34 30 0`} /><circle cx={40 + i * 30} cy={y - 4} r="3" /></g>)}</g>))}</g>;
  if (item.art === "zip") drawing = <g stroke={c}>{[60, 100, 140].map((x) => <g key={x}><path d={`M${x} 40V220`} strokeWidth="16" /><path d={`M${x} 40V220`} stroke="#fff" strokeWidth="6" strokeDasharray="3 4" /><rect x={x - 9} y="62" width="18" height="30" rx="7" fill="#06331f" stroke="none" /></g>)}</g>;
  if (item.art === "thread") drawing = [[58, c], [100, "#3dbb85"], [142, "#0e5a3a"]].map(([x, col]) => (
    <g key={x}><rect x={x - 18} y="82" width="36" height="96" fill={col} />{[96, 110, 124, 138, 152, 164].map((y) => <path key={y} d={`M${x - 18} ${y}l36 -8`} stroke="#fff" opacity=".35" />)}
      <rect x={x - 22} y="70" width="44" height="14" rx="4" fill="#d9c9a5" /><rect x={x - 22} y="176" width="44" height="14" rx="4" fill="#d9c9a5" /></g>));
  return (
    <svg className={`art ${className}`} viewBox="0 0 200 260" role="img" aria-label={item.name}>
      <defs><Pattern id={uid} pattern={item.pattern} color={c} /></defs>
      <ellipse cx="100" cy="240" rx="66" ry="7" fill="#0b6b43" opacity=".12" />
      {drawing}
    </svg>
  );
}
