// Dibuja cuadros sueltos del video (sin renderizarlo entero) para revisarlos antes.
//   node herramientas/cuadros.mjs guion.json carpeta_salida [segundos...]
// Sin segundos: un cuadro a mitad de cada escena + uno de la placa final.
import { bundle } from "@remotion/bundler";
import { renderStill, selectComposition } from "@remotion/renderer";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { resolve, dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const [, , guionRuta, salida, ...seg] = process.argv;
const guion = JSON.parse(readFileSync(guionRuta, "utf8"));
mkdirSync(salida, { recursive: true });
const fin = (e) => Math.min(e.fin, guion.duracionVoz + 0.3);
const tiempos = seg.length
  ? seg.map(Number)
  : [...guion.escenas.flatMap((e) => [e.ini + (fin(e) - e.ini) * 0.35, e.ini + (fin(e) - e.ini) * 0.9]), guion.duracionVoz + 1.5];
const serveUrl = await bundle({ entryPoint: join(raiz, "src/index.ts"), publicDir: join(raiz, "public") });
const chromiumOptions = { gl: "swangle" };
const browserExecutable = process.env.CHROME_PATH || (existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : null);
const comp = await selectComposition({ serveUrl, id: "Ensayo", inputProps: guion, chromiumOptions, browserExecutable });
for (const [i, t] of tiempos.entries()) {
  const frame = Math.min(comp.durationInFrames - 1, Math.max(0, Math.round(t * comp.fps)));
  const out = join(salida, `c${String(i).padStart(2, "0")}_${t.toFixed(1)}s.png`);
  await renderStill({ serveUrl, composition: comp, frame, output: out, inputProps: guion, chromiumOptions, browserExecutable, imageFormat: "png" });
  console.log(out);
}
