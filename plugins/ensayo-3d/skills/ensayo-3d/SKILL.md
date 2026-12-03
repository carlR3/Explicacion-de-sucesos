---
name: ensayo-3d
description: Hace videos verticales tipo «ensayo visual 3D», como los de Fe y Política sobre Bukele: cada frase es una metáfora en 3D (protagonistas de luz que caminan, mercados de colores, la ciudad desde arriba con las calles en rojo, mapas con relieve y agua turquesa, velas por muertos, multitudes, fuego y humo, celulares con amenazas, siluetas en un escenario), cifras que suben y subtítulos en cajita arriba, sin logo, sin música ni efectos. Úsala cuando Carlos pida un video así, «como esos», un ensayo 3D, un explicador con metáforas en 3D sobre política, sucesos o actualidad, o mande un audio para hacer un video de ese estilo.
---

# Ensayo visual 3D

Convierte un tema o un audio en un video vertical de 45 a 90 s en el estilo de los videos de referencia de Fe y Política. Lleva un gancho con una pregunta y una metáfora en 3D por frase, con la cámara siempre en movimiento, gente que camina de verdad, cielos con nubes y luz cálida. Los protagonistas de la historia son personas de luz que brillan. Las cifras salen en pastillas que cuentan al ritmo de la voz. Los subtítulos van arriba en frases cortas dentro de una cajita oscura, con las cifras y las palabras clave en cian. **Sin logo** (el video sale limpio y termina con la última imagen) y **sin música ni efectos de sonido**: eso lo pone Carlos en la edición.

Habla con Carlos en español sencillo: sin rutas, sin nombres de archivos y sin jerga técnica.

Archivos de esta skill (la carpeta se muestra al cargarla):
- `references/guion.md`: cómo se escribe el guion, con el análisis de las referencias, las reglas y la autocrítica. **Léelo antes de escribir.**
- `references/metaforas.md`: qué imagen va con cada idea y las reglas de dirección. **Léelo antes de planear las escenas.**
- `references/escenas.md`: el formato del plan (mundos, elementos, cámaras, tiempos). **Tenlo abierto mientras escribes el plan.**
- `kit/`: el motor (Remotion + Three.js), las herramientas y `preparar.sh`.
- `kit/ejemplos/plan_haiti.json` y `guion_haiti.txt`: un plan completo de 18 escenas, hecho sobre el guion de una referencia. **Míralo antes de escribir tu primer plan.**

## 0. Antes de empezar: una sola tarjeta de preguntas

Pregunta con AskUserQuestion, en una sola tarjeta, lo que Carlos no haya dicho:
1. **Voz**: (a) «Te doy el guion y yo genero o grabo la voz», o (b) «Ya tengo el audio». Si ya mandó un audio, no preguntes: es la (b).
2. **Duración**: unos 45, 60 (lo recomendado, como las referencias) o 90 segundos.

El estilo ya está definido por esta skill: no lo preguntes. El video va **sin logo**: no preguntes por marca. Solo si Carlos pide un logo para ese video, pídele el PNG y úsalo (ver «marca» en `references/escenas.md`). Si Carlos mandó un audio y dijo «automático», no preguntes nada: transcribe y sigue hasta el final.

## 1. Preparar el taller

```bash
bash <carpeta de la skill>/kit/preparar.sh
```

Copia el motor a `~/ensayo3d`, instala lo que haga falta (Remotion, Three.js, sherpa-onnx) y baja el reconocedor de voz (Parakeet, unos 470 MB, de GitHub) a `~/modelos`. Si ya estaba hecho, tarda segundos. Cada video va en `~/ensayo3d/proyectos/<nombre-corto>/`.

## 2. Investigar y escribir el guion

1. Busca el tema en la web con varias fuentes, búsquedas separadas por cada dato y fuentes primarias cuando las haya. Arma la **ficha de datos**: cada cifra, fecha, nombre y cita con su fuente.
2. Escribe el guion siguiendo `references/guion.md`: gancho con pregunta, cifras concretas, detonante, cita, giro final y «Envíaselo a…». Frases de 6 a 14 palabras, a 2,7 palabras por segundo de la duración pedida.
3. Al lado de cada frase anota la metáfora que va a tener (con `references/metaforas.md`). Si una frase no tiene imagen clara, reescríbela.
4. Hazle la autocrítica de `references/guion.md` y corrige **antes** de entregar: a Carlos le cuesta créditos volver a generar la voz.
5. Entrégale el guion limpio, listo para pegar en ElevenLabs, junto con la ficha de datos y sus fuentes. Pídele el MP3 de la voz sola. Guarda el texto en `proyectos/<nombre>/guion.txt`.

En modo (b), con el audio ya hecho: transcríbelo (paso 3), sácale el texto, verifica en la web los datos que dice y sigue. Pregunta solo si un dato es falso o dudoso.

## 3. Transcribir la voz

```bash
cd ~/ensayo3d && cp <audio> public/voz/<nombre>.mp3
python3 herramientas/transcribir.py public/voz/<nombre>.mp3 proyectos/<nombre>/transcripcion.json
```

Da cada palabra con su tiempo. Imprime la lista con tiempos para escribir los `@palabra` del plan:
`python3 -c "import json;print(' '.join(f\"{p['t']}[{p['ini']:.1f}]\" for p in json.load(open('proyectos/<nombre>/transcripcion.json'))['palabras']))"`

## 4. Planear las escenas

Escribe `proyectos/<nombre>/plan.json` con `references/escenas.md` y `references/metaforas.md`:
- **De 12 a 20 escenas para 60 s**, con un cambio visual cada 2 a 4 s (un corte o algo que pasa dentro de la escena).
- Cada escena tiene su `nota` (qué metáfora es), su mundo, su ambiente, una cámara que se mueve, sus elementos con tiempos `@palabra`, y las cifras y etiquetas cuando la voz las dice.
- Por lo menos 5 mundos distintos en el video, nunca dos escenas iguales seguidas, y el mismo mundo dos o tres frases seguidas cuando es la misma idea.
- `claves`: de 3 a 6 palabras que salen en cian en los subtítulos.
- Sin `marca` (sin logo), salvo que Carlos lo pida para ese video.
- Los protagonistas (las víctimas, los que desaparecieron, «los cuatro») van como personas de luz (`multitud` con `estilo: "luz"`), y la gente camina o celebra en vez de quedarse quieta.

Si una metáfora necesita una pieza que no existe, hazla en `src/elementos/` con el mismo estilo (formas simples, colores vivos, luz que brilla, nada de caras), regístrala y pruébala con un cuadro antes de usarla.

## 5. Sincronizar, dibujar cuadros y revisar (antes del render largo)

```bash
cd ~/ensayo3d
python3 herramientas/sincronizar.py proyectos/<n>/plan.json proyectos/<n>/transcripcion.json proyectos/<n>/guion.json proyectos/<n>/guion.txt
node herramientas/cuadros.mjs proyectos/<n>/guion.json proyectos/<n>/cuadros
python3 herramientas/hoja.py proyectos/<n>/cuadros proyectos/<n>/hoja.jpg 220 8
```

`sincronizar.py` corrige lo que el reconocedor oyó mal usando `guion.txt` e imprime qué dice la voz en cada escena: confirma que cada escena empieza en su frase. `cuadros.mjs` dibuja dos cuadros por escena (al 35 % y al 90 %) y el último cuadro. Tarda de 1 a 3 minutos.

**Mira la hoja con ojo crítico** y corrige el plan hasta que todo pase:
- [ ] Cada cuadro se entiende sin sonido y dice lo mismo que la voz en ese momento.
- [ ] Nada importante cortado en los bordes ni tapado por los subtítulos. Lo importante va al centro.
- [ ] Las cifras llegan a su número cuando la voz lo dice y las etiquetas están en su sitio.
- [ ] Hay luz suficiente: en las escenas de noche se ve lo que importa (faros, fuego, ventanas, personas de luz).
- [ ] Los protagonistas se distinguen de un vistazo (brillan) y la gente se mueve.
- [ ] Hay variedad de mundos, ángulos y colores, y nada se repite seguido.
- [ ] Las banderas y los mapas son los del país correcto.
- [ ] Ninguna persona real tiene cara: solo siluetas con su nombre.

Para mirar un momento puntual: `node herramientas/cuadros.mjs <guion.json> <carpeta> 12.5 13.2` (los segundos que quieras).

Cuando la hoja esté bien, **mándale la hoja a Carlos** (SendUserFile) con una línea por escena y espera su visto bueno antes del render largo. A él le molesta esperar el render completo para pedir cambios. Si está en modo automático, sigue sin esperar.

## 6. Render y entrega

```bash
cd ~/ensayo3d && node herramientas/render.mjs proyectos/<n>/guion.json proyectos/<n>/render
```

- Renderiza cada escena aparte, sin sonido, las une sin recodificar y les pone la voz. Tarda de 0,5 a 1 segundo por cuadro en esta máquina: unos 15 a 30 minutos para 60 s. Lánzalo en segundo plano (`nohup ... &`), sigue el avance en el registro y avísale a Carlos cuánto falta.
- Para cambios en una o dos escenas, rehaz solo esas: `--escenas 3,7` (el número de la parte es el de la escena). Para rehacer todo: `--todo`. Para una prueba rápida a media resolución: `--rapido` (no para entregar).
- Al terminar, saca una hoja del video a 1 cuadro por segundo (`ffmpeg -i video.mp4 -vf "fps=1,scale=180:-2,tile=10x7" -frames:v 1 hoja_final.jpg`). Revísala y confirma que la voz va en sincronía con la imagen.
- Entrega con SendUserFile el `video.mp4` y, en el mismo mensaje, el texto para publicar: título (el gancho), una descripción de 2 a 3 líneas, 5 a 8 hashtags y las fuentes.

## Reglas fijas

- Sin logo, sin música, sin efectos de sonido, sin narración inventada: solo la voz que mande Carlos.
- Datos verificados con fuente. Personas acusadas: «según…», «presuntamente». Nada de menores ni de víctimas de violencia sexual.
- Personas reales solo en silueta, sin cara, con su nombre en etiqueta.
- Para mapas, banderas y lugares específicos, verifica en la web cómo son y dónde quedan antes de ponerlos. Los mapas salen de datos reales (world-atlas) y las banderas de flag-icons.
- Nada de escenarios repetidos ni monótonos. Si el catálogo no alcanza para una idea, haz la pieza nueva.
