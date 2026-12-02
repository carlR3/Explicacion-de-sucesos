// Renderiza el video por partes (una por escena + la placa final), sin sonido, y después las une con la voz.
//   node herramientas/render.mjs guion.json carpeta_salida [--escenas 3,5] [--rapido]
// --escenas: vuelve a hacer solo esas partes (las demás se reusan si ya existen).
// --rapido: mitad de resolución para una prueba (no para entregar).
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawnSync } from "node:child_process";
import os from "node:os";

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const args = process.argv.slice(2);
const opt = (k) => {
  const i = args.indexOf("--" + k);
  return i < 0 ? null : args[i + 1];
};
const [guionRuta, salida] = args.filter((a, i) => !a.startsWith("--") && !(i > 0 && args[i - 1] === "--escenas"));
const guion = JSON.parse(readFileSync(guionRuta, "utf8"));
const soloEstas = opt("escenas") ? opt("escenas").split(",").map(Number) : null;
const rapido = args.includes("--rapido");
mkdirSync(join(salida, "partes"), { recursive: true });

const serveUrl = await bundle({ entryPoint: join(raiz, "src/index.ts"), publicDir: join(raiz, "public") });
const chromiumOptions = { gl: "swangle" };
const browserExecutable = process.env.CHROME_PATH || (existsSync("/usr/bin/google-chrome") ? "/usr/bin/google-chrome" : null);
const inputProps = { ...guion };
const comp = await selectComposition({ serveUrl, id: "Ensayo", inputProps, chromiumOptions, browserExecutable });
const fps = comp.fps;

// partes: cada escena y la placa final
const cortes = guion.escenas.map((e) => Math.round(e.ini * fps));
const finVoz = Math.round((guion.duracionVoz + 0.35) * fps);
const partes = cortes.map((c, i) => [c, (i + 1 < cortes.length ? cortes[i + 1] : finVoz) - 1]);
partes.push([finVoz, comp.durationInFrames - 1]);

const inicio = Date.now();
for (const [i, [a, b]] of partes.entries()) {
  if (b < a) continue;
  const nombre = join(salida, "partes", `p${String(i + 1).padStart(2, "0")}.mp4`);
  const rehacer = args.includes("--todo") || (soloEstas && soloEstas.includes(i + 1));
  if (existsSync(nombre) && !rehacer) continue; // ya estaba hecha
  const tmp = nombre.replace(/\.mp4$/, ".tmp.mp4");
  const t0 = Date.now();
  await renderMedia({
    serveUrl,
    composition: comp,
    codec: "h264",
    outputLocation: tmp,
    inputProps,
    frameRange: [a, b],
    muted: true,
    crf: 18,
    pixelFormat: "yuv420p",
    x264Preset: "veryfast",
    concurrency: Math.max(1, os.cpus().length),
    chromiumOptions,
    browserExecutable,
    scale: rapido ? 0.5 : 1,
  });
  renameSync(tmp, nombre);
  console.log(`parte ${i + 1}/${partes.length} lista (${b - a + 1} cuadros, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
}

// unir las partes (sin volver a codificar) y ponerle la voz
const lista = partes.map((_, i) => `file '${resolve(join(salida, "partes", `p${String(i + 1).padStart(2, "0")}.mp4`))}'`).filter((l) => existsSync(l.slice(6, -1)));
writeFileSync(join(salida, "lista.txt"), lista.join("\n") + "\n");
const mudo = join(salida, "video_mudo.mp4");
let r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", join(salida, "lista.txt"), "-c", "copy", mudo]);
if (r.status !== 0) throw new Error("no se pudieron unir las partes: " + r.stderr);
const final = join(salida, "video.mp4");
const voz = guion.voz ? join(raiz, "public", guion.voz) : null;
if (voz && existsSync(voz)) {
  r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mudo, "-i", voz, "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", final + ".tmp.mp4"]);
} else {
  r = spawnSync("ffmpeg", ["-y", "-loglevel", "error", "-i", mudo, "-c", "copy", "-movflags", "+faststart", final + ".tmp.mp4"]);
}
if (r.status !== 0) throw new Error("no se pudo poner la voz: " + r.stderr);
renameSync(final + ".tmp.mp4", final);
console.log(`listo: ${final} (${((Date.now() - inicio) / 60000).toFixed(1)} min)`);
