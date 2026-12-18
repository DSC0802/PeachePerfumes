import fs from "node:fs";
import path from "node:path";
const dir = path.dirname(new URL(import.meta.url).pathname).replace(/^\/([A-Z]:)/, "$1");
const plantilla = fs.readFileSync(path.join(dir, "plantilla.html"), "utf8");
const C = { cobalto: "#2f5bff", rubi: "#d8203f", ambar: "#ffa41f", esmeralda: "#19a874" };
const COL = [C.cobalto, C.ambar, C.rubi, C.esmeralda];
const punto = (r, a) => [100 + r * Math.cos(a), 100 - r * Math.sin(a)];
const gajo = (r1, r2, a1, a2) => { const [x1,y1]=punto(r2,a1),[x2,y2]=punto(r2,a2),[x3,y3]=punto(r1,a2),[x4,y4]=punto(r1,a1);
  return `M${x1} ${y1} A${r2} ${r2} 0 0 0 ${x2} ${y2} L${x3} ${y3} A${r1} ${r1} 0 0 1 ${x4} ${y4}Z`; };
let svg = `<svg viewBox="0 0 200 100"><defs><radialGradient id="lz" cx="50%" cy="100%" r="100%"><stop offset="0" stop-color="#fff" stop-opacity=".6"/><stop offset=".55" stop-color="#fff" stop-opacity=".12"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>`;
for (let i = 0; i < 9; i++) { const a1 = i/9*Math.PI, a2 = (i+1)/9*Math.PI;
  svg += `<path d="${gajo(58,98,a1,a2)}" fill="${COL[i%4]}"/>`;
  svg += `<path d="${gajo(30,58,a1,a2)}" fill="${i%2===0 ? "rgba(255,255,255,.55)" : COL[(i+2)%4]}"/>`; }
svg += `<path d="M70 100 A30 30 0 0 1 130 100Z" fill="${C.ambar}"/><path d="M2 100 A98 98 0 0 1 198 100Z" fill="url(#lz)"/><g fill="none" stroke="#05070a" stroke-width="1.6">`;
for (let i = 0; i <= 9; i++) { const a = i/9*Math.PI; const [x1,y1]=punto(30,a),[x2,y2]=punto(98,a); svg += `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`; }
svg += `<path d="M2 100 A98 98 0 0 1 198 100" stroke-width="3.2"/><path d="M42 100 A58 58 0 0 1 158 100"/><path d="M70 100 A30 30 0 0 1 130 100"/></g></svg>`;

const PERFUMES = {
  mandarin: { frasco: "odyssey-mandarin-sky-elixir-edp.webp", calido: ["#ff9b3d", "#8f3a0b"], cristal: "#ff8a1f",
    ingr: [{ f: "mandarina.png", n: 5, prof: [2,0,1,0,1] }, { f: "naranja-rodaja.png", n: 5, prof: [1,2,0,1,0] }, { f: "vainilla.png", n: 2, prof: [0,1], t: 1.3 }] },
  khamrah: { frasco: "lattafa-khamrah-qahwa.webp", calido: ["#c77a3a", "#3d1a08"], cristal: "#ffa41f",
    ingr: [{ f: "cafe.png", n: 6, prof: [2,0,1,0,1,2] }, { f: "canela.png", n: 4, prof: [1,0,2,1], t: 1.2 }] },
  mayar: { frasco: "lattafa-mayar-cherry-intense-edp.webp", calido: ["#e2425e", "#5a0a1c"], cristal: "#d8203f",
    ingr: [{ f: "cerezas.png", n: 5, prof: [2,0,1,0,1] }, { f: "rosa.png", n: 3, prof: [1,2,0] }, { f: "vainilla.png", n: 2, prof: [0,1], t: 1.3 }] },
  iconic: { frasco: "club-de-nuit-iconic-edp.webp", calido: ["#4f7bff", "#0b1a52"], cristal: "#2f5bff",
    ingr: [{ f: "limon.png", n: 4, prof: [2,0,1,0] }, { f: "manzana.png", n: 3, prof: [1,2,0] }, { f: "rosa.png", n: 2, prof: [0,1] }] },
};
const FORMATOS = {
  horizontal: { W: 1920, H: 1080, VITRAL_W: 760, VITRAL_TOP: 40, RAYO_TOP: 260, RAYO_W: 260, RAYO_H: 860, FRASCO_H: 560, FRASCO_TOP: 420, CHARCO_W: 760 },
  vertical: { W: 1080, H: 1920, VITRAL_W: 900, VITRAL_TOP: 250, RAYO_TOP: 500, RAYO_W: 240, RAYO_H: 1150, FRASCO_H: 640, FRASCO_TOP: 860, CHARCO_W: 720 },
};
const [perf = "mandarin", formato = "horizontal", salida = "index.html"] = process.argv.slice(2);
const p = PERFUMES[perf], f = FORMATOS[formato];
const vals = { ...f, RES: formato === "horizontal" ? "landscape" : "portrait", DUR: 7,
  SUELO_TOP: f.FRASCO_TOP + f.FRASCO_H, REFLEJO_TOP: f.FRASCO_TOP + f.FRASCO_H,
  CALIDO_1: p.calido[0], CALIDO_2: p.calido[1], CRISTAL: p.cristal, FRASCO: "assets/" + p.frasco,
  VITRAL_SVG: svg, CRISTALES: JSON.stringify(Object.values(C)), INGR: JSON.stringify(p.ingr) };
const html = plantilla.replace(/\{\{(\w+)\}\}/g, (_, k) => { if (!(k in vals)) throw new Error("falta " + k); return vals[k]; });
fs.writeFileSync(path.resolve(salida), html);
console.log("ok", perf, formato, salida);
