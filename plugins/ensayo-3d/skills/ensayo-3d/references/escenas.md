# El plan de escenas (plan.json)

El video se describe en un JSON. Cada escena es un mundo 3D con elementos, una cámara que se mueve, y etiquetas y cifras encima. Los tiempos se escriben con las palabras del audio y `sincronizar.py` los pasa a segundos.

```json
{
  "voz": "voz/NOMBRE.mp3",
  "claves": ["Bukele", "ONU", "mitad"],
  "escenas": [
    {"desde": "Porque llegó", "nota": "qué metáfora es", "mundo": "mapa", "ambiente": "noche",
     "camara": {...}, "opciones": {...}, "elementos": [...], "etiquetas": [...], "cifras": [...]}
  ]
}
```

- `claves`: palabras que salen en cian dentro de la cajita oscura de los subtítulos. Las cifras ya salen en cian solas. Usa de 3 a 6, las que pesan.
- `subtitulos`: `"caja"` (por defecto: frases cortas de 2 a 4 palabras en una cajita oscura translúcida, como la referencia) o `"karaoke"` (el estilo anterior, palabra por palabra con la cajita azul de selección).
- **Sin logo por defecto.** El video sale limpio y termina medio segundo después de la última palabra. Solo si Carlos pide una marca para ese video: pon su PNG en `public/marca/` y agrega `"marca": {"logo": "marca/archivo.png", "nombre": "NOMBRE", "lema": "..."}`; eso pone el logo de agua abajo y 3 s de placa final (`cierre` cambia los segundos).
- La primera escena no lleva `desde` (empieza en 0). Las demás empiezan donde se dice su `desde` y terminan donde empieza la siguiente.

## Tiempos

Valen en `desde`, `aparece`, `desaparece`, `t0`, `t1`, `t`, `sube` y `cambios`:

| Escribes | Significa |
|---|---|
| `"@palabra"` | cuando empieza esa palabra (la primera vez desde que empieza la escena) |
| `"@dos palabras"` | cuando empieza esa frase |
| `"@palabra+0.4"`, `"@palabra-0.2"` | con ajuste en segundos |
| `"@fin:palabra"` | cuando termina la palabra |
| `"+1.5"` | 1,5 s después de que empieza la escena |
| `12.3` | segundo exacto |

Las palabras se escriben como las escribió el reconocedor (por ejemplo «20.000», no «veinte mil»). Mira la transcripción impresa. Se busca de forma aproximada, así que tildes y mayúsculas no importan.

## Cámara

```json
"camara": {"desde": [x,y,z], "hasta": [x,y,z], "mira": [x,y,z], "miraHasta": [x,y,z], "fov": 42, "fovHasta": 38, "curva": "suave|lineal|salida", "vaiven": 0.05}
```

- Siempre se mueve (nunca fija): acercarse lento (dolly), subir (grúa), bajar o pasar de lado. Un movimiento de 3 a 8 unidades por escena basta.
- `pasos`: movimientos de varias partes, `[{"t": "@palabra", "pos": [..], "mira": [..], "fov": 40}, ...]`.
- `"camara": "avance"` usa una de las cámaras ya hechas de cada mundo (ver abajo).
- El eje Y es hacia arriba. La cámara mira hacia −Z (al fondo). Una persona mide 1,2.
- Pantalla vertical: se ve poco a los lados (con `fov` 42 a 10 de distancia, unas 4,5 unidades de ancho). Pon las cosas importantes en el centro (x entre −2 y 2) y deja libre la franja de arriba (subtítulos).

## Ambientes (`ambiente`)

| Ambiente | Qué es | Para qué sirve |
|---|---|---|
| `atardecer` | cielo morado a naranja, luz cálida | el más usado: drama, multitudes, calles |
| `noche` | azul oscuro, luna, estrellas, ventanas encendidas | peligro, crimen, miedo |
| `dia` | cielo azul y piso arena | datos, formaciones, ejércitos, logística |
| `oscuro` | casi negro | velas (muertos), cosas que brillan solas |
| `escenario` | teatro oscuro | quién dijo qué |
| `mapa` | azul profundo (lo pone solo el mundo `mapa`) | geografía |
| `amanecer` | rosado suave con nubes | esperanza, final feliz |
| `ocaso` | violeta arriba, naranja abajo, nubes rosadas | finales, «nadie sabe», reflexión |
| `polvo` | todo dorado y lavado por el polvo, neblina cerca | desierto, frontera, convoyes, caminos de tierra |

`dia`, `atardecer`, `amanecer` y `ocaso` traen nubes esponjosas que se mueven despacio (`opciones.nubes: false` las quita). Todas las escenas llevan una viñeta suave en las orillas.

`opciones.ambiente` cambia colores sueltos, por ejemplo `{"cielo": ["#..","#..","#.."]}`. `opciones.nieblaCerca` y `opciones.nieblaLejos` controlan la neblina.

## Mundos (`mundo`)

### `calle`: calle de barrio que se pierde al fondo
- La calle va de z = 6 a z = −90. El asfalto está entre x = −4 y 4, las aceras llegan a ±6,2 y después vienen las casas. Tiene postes con cables, faroles y montaña o volcán al fondo.
- `opciones`: `largo` (90), `ancho` (8), `ventanas` (0–1, cuántas encendidas), `banderines` (true = calle de fiesta con banderines y bombillos), `banderinesColores` (por ejemplo `["#00209f","#d21034"]`), `faroles` (false = sin faroles), `volcan` (false), `semilla`.
- `mercado: true`: calle de tierra con fachadas de colores vivos, toldos rayados, puestos con cajas de frutas, telas colgadas de las fachadas y alfombras en el piso. `tierra: true` deja la calle sin asfaltar sin el mercado; `vivos: true` solo cambia las fachadas a colores vivos.
- Cámaras: `avance` (a la altura de una persona, hacia el fondo), `baja` (de arriba hacia la calle), `sube` (se eleva), `lateral`.
- Usos: crimen, barrios, migración (gente que se va), fiesta (el miedo cambió de bando), velas en la calle.

### `barrio`: la ciudad vista desde arriba
- Manzanas llenas de casitas de colores con árboles redondos y calles de tierra, en un cuadrado de 70 × 70 alrededor del origen (manzanas de 12).
- `opciones`: `tam` (70), `manzana` (12), `semilla`, `asfalto` (true = calles grises), `zonas` {`t0`, `t1`, `centro`: [x, z], `color`} (las calles se van pintando de rojo brillante desde el centro: zona de pandillas, apagón, inundación), `resaltar` {`en`: [x, z], `radio` (4), `color`, `t0`} (anillo rojo que marca un lugar, con un mercado de puestos de colores adentro).
- Cámaras: `arriba` (cenital que baja despacio), `oblicua`, `baja`.
- Usos: quién controla la ciudad, dónde pasó algo, cuánto territorio, un mercado o un barrio concreto.

### `plaza`: plaza grande con edificios de balcones alrededor
- Es una zona abierta alrededor del origen. Hay fachadas en z = −40 y a los lados en x = ±36.
- `opciones`: `tam`, `color` (fachadas), `colorPiso`.
- Cámaras: `avance`, `alto` (desde arriba).
- Usos: mítines, elecciones, protestas, celebraciones, «el pueblo».

### `explanada`: arena, césped o pista hasta el horizonte
- `opciones`: `suelo` (`arena` por defecto, `cesped`, `pista`, `tierra`), `pista` (true = franja de asfalto), `rejilla` (false = sin cuadrícula), `montanas` (false).
- Cámaras: `avance`, `alto`, `ras` (a ras del piso).
- Usos: ejércitos y formaciones (cuántos son), helicópteros que llegan, aviones, la mitad que falta, multitudes enormes vistas desde el aire.

### `mapa`: países en 3D con relieve y la costa que brilla
- El mundo se proyecta solo: los países de `enfoque` llenan la pantalla. Cámara típica: `{"desde": [0,24,12], "hasta": [0,20,9], "mira": [0,0,0]}`. Para acercar, baja la cámara (12–15 de alto) o sube `margen`.
- `opciones`:
  - `enfoque`: códigos de país, por ejemplo `["do","ht"]`. O `region`: `{"lon": [-72.8,-71.9], "lat": [18.3,18.9]}` para una ciudad.
  - `detalle`: `"alto"` para acercamientos (bordes finos). `margen`: 0,25 por defecto.
  - La tierra sale con relieve (verde, oliva y café, con montañas) y el mar con agua turquesa bajita alrededor de las costas, como la referencia. `relieve: false` la deja de un color plano (`colorTierra`); `bajito: false` quita el agua turquesa.
  - `resaltar`: `[{"pais": "ht", "bandera": true | "color": "#c0392b", "aparece": "@Haití", "sube": "@palabra", "brillo": true}]`.
  - `nombres`: `[{"pais": "ht", "texto": "HAITÍ", "aparece": "@..."}]` pone una pastilla con el nombre. Sin `texto`, usa el nombre en español.
  - `marcadores`: `[{"lugar": "santiago" | "lon": .., "lat": .., "nombre": "SANTIAGO", "aparece": "@..", "color": "#fff", "objetivo": true}]`. Con `objetivo` sale una mira de tiro.
  - `flechas`: `[{"de": "san salvador", "a": "puerto principe", "t0": "@llegó", "t1": "@semanas"}]` dibuja una ruta que se traza en el aire.
  - `mancha`: `{"pais": "ht", "desde": "puerto principe", "radio": 5, "color": "#ff3b30", "t0": "@..", "t1": "@.."}` es algo que se esparce (pandillas, sequía, epidemia).
- Lugares por nombre: las ciudades de RD (Santo Domingo y sus municipios, Santiago, Puerto Plata, La Romana, San Pedro de Macorís, Higüey, Punta Cana, La Vega, Moca, San Francisco de Macorís, Baní, San Cristóbal, Azua, Barahona, San Juan, Bonao, Cotuí, Montecristi, Dajabón, Mao, Nagua, Samaná, Las Terrenas, Hato Mayor, El Seibo, Jarabacoa, Constanza, Pedernales, Neiba, Monte Plata, Elías Piña, Jimaní, Boca Chica, Sosúa, Cabarete). También Puerto Príncipe, Cabo Haitiano, San Salvador, San Juan PR, La Habana, Miami, Nueva York, Madrid, Caracas, Bogotá, Ciudad de México, Washington y Panamá. Otro lugar va con `lon` y `lat`.
- Países por código: las Américas completas, España y Europa, Rusia, Ucrania, Israel, Palestina, Irán, China, Japón, las Coreas, India y otros. La lista está en `src/mundos/mapa.tsx`.

### `escenario`: teatro con telón, focos de colores y público de espaldas
- La tarima está en y = 0, z de −4 a 4. Los personajes van en z ≈ 0 y x entre −2 y 2. El público queda abajo, en z de 7 a 11.
- `opciones`: `focos` (`[{"x": -1.6, "color": "#ff5a4a"}, {"x": 1.6, "color": "#ffd28a"}]`), `telon` (color), `pantalla` (`{"x": 1.6, "color": "#ffcf8a"}`, un rectángulo de luz atrás).
- Cámaras: `frente`, `cerca`.
- Usos: quién dijo qué, debates, respuestas, discursos. Pon una `silueta` por persona, con su color de contorno y su `etiqueta`.

### `mesa`: mesa de madera vista desde arriba
- Los documentos van en y ≈ 0,02. Cámara `arriba`.
- Usos: expedientes, contratos, leyes, hojas de vida, sentencias, con un sello que cae.

### `vacio`: solo cielo, piso y un foco de luz
- `opciones`: `foco` (true por defecto: luz sobre el centro), `focoColor`, `montanas`.
- Usos: un objeto protagonista (balanza, calendario, barras, bloques, urna, dinero, velas en la oscuridad).

## Elementos (`elementos`)

Todos aceptan `aparece` y `desaparece` (entra con un saltito y sale rápido), `en` (posición [x,y,z]), `escala` y `mira` (giro en radianes).

| tipo | Qué es | Campos principales |
|---|---|---|
| `multitud` | muchas personas (miles) | `cantidad`, `formacion` (`cuadricula` / `multitud` / `fila` / `filas` / `circulo`), `centro`, `ancho`, `profundidad`, `separacion`, `desde`+`hasta` (para `fila`), `estilo` (`civil` / `soldado` / `casco_azul` / `silueta` / `preso` / `policia` / `medico` / `luz`), `color` o `colores`, `pantalon`, `sentados`, `escala`, `aparecen` {`t0`,`t1`,`orden`: `frente`/`fondo`/`azar`/`centro`}, `caminan` {`velocidad`,`direccion`:[x,z],`enSitio`} (caminan de verdad: piernas y brazos; con `enSitio` marchan sin avanzar), `destacados` {`cantidad`,`color`,`accion`: `brillan`/`salen`/`suben`, `hacia`:[x,y,z], `t0`,`t1`}, `banderas` {`pais`,`cada`}, `animo` (0–1: parte de la gente con los brazos arriba, saltando: celebración o protesta) |
| | `estilo: "luz"` = personas de luz crema y dorada con brillo alrededor: los protagonistas de la historia (las víctimas, los que desaparecieron, «los cuatro técnicos»). `color` cambia el tono de la luz. | |
| `silueta` | una persona grande en silueta con luz de contorno (sin cara) | `en`, `alto` (2,2), `contorno` (color), `accesorio` (`gorra`/`pelo`/`pelo_largo`/`moño`/`sombrero`/`casco`/`calvo`), `pose` (`parado`/`habla`/`señala`/`brazo_arriba`/`abierto`/`brazos`) |
| `velas` | una vela por vida (muertos, víctimas) | `cantidad`, `centro`, `ancho`, `profundidad`, `forma` (`rect`/`circulo`), `aparecen` {`t0`,`t1`} |
| `bandera` | bandera en asta que ondea | `pais`, `en`, `alto`, `ancho`, `sube` {`t0`,`t1`} (se iza), `sinAsta` |
| `helicoptero` | helicóptero militar con aspas que giran | `en` o `ruta` {`desde`,`hasta`,`t0`,`t1`}, `foco` (reflector), `color` |
| `blindado` | vehículo militar con cabina, torreta y ruedas con rin; traquetea cuando va en `ruta` | `en` o `ruta`, `bandera`, `faros` (faros grandes y luz en el piso, para la noche), `torreta` (false), `quemado` (negro, sin luces: ponle `fuego` encima), `color` |
| `avion` | avión de carga con rampa abierta y luz adentro | `en` o `ruta`, `rampa`, `luzAdentro`, `vuela` |
| `calendario` | calendario que pasa hojas | `en`, `fechas` (`["2015-08-14", ...]`), `cambios` (tiempos de cada vuelta) |
| `balanza` | balanza dorada que compara | `izq`/`der`: {`pais`,`valor`,`texto`,`velas`}, `t0` (cuando se inclina) |
| `barras` | cilindros de cristal que se llenan (gráfica) | `barras`: [{`valor`,`color`,`texto`}], `maximo`, `alto`, `t0`, `t1`, `meta` {`valor`,`texto`} |
| `bloques` | bloques de piedra con un número | `bloques`: [{`valor`,`titulo`,`sub`,`pais`,`velas`}] |
| `dinero` | pacas de billetes que se apilan | `pacas`, `t0`, `t1`, `ancho`, `color` |
| `urna` | urna de votación que se llena | `bandera`, `llena` (0–1), `t0`, `t1`, `tapa` (color) |
| `documento` | hoja sobre la mesa, con sello | `titulo`, `campos` ([["Misión","Haití"],...]), `sello` {`texto`,`t`,`color`}, `foto`, `rot`, `franja` |
| `edificio` | edificio de gobierno con columnas y cúpula | `en`, `nombre`, `cupula`, `luces` |
| `carcel` | `vista`: `reja` (reja con letrero) o `complejo` (pabellones desde el aire) | `letrero`, `nombre`, `pabellones` |
| `casa` | casa sola | `color`, `luz` |
| `pancarta` | pancarta con texto sostenida en palos | `texto`, `ancho`, `color`, `fondo`, `borde` |
| `letrero` | pastilla con texto dentro del mundo 3D | `texto`, `en`, `alto`, `estilo`, `sub` |
| `rotulo` | texto pegado a una superficie (fachada, piso) | `texto`, `en`, `ancho`, `rot`, `color`, `fondo`, `brilla` |
| `luz` | halo de luz suelto | `en`, `tam`, `color`, `fuerza` |
| `fuego` | llamas que suben, brasas, luz naranja en el piso y columna de humo negro | `en`, `tam` (1), `t0` (cuando prende), `humo` (false o un color), `viento` [x, z] |
| `humo` | solo la columna de humo (sin llamas) | `en`, `tam`, `humo` (color) |
| `celular` | teléfono flotando con un chat y un brillo detrás | `en`, `mensajes` (lista de textos; sin ella salen rayitas), `titulo` («Número desconocido»), `t0` y `cada` (van llegando los mensajes), `brillo` (color, rojo por defecto), `rot`, `escala` |

Si una metáfora necesita algo que no está, se hace la pieza nueva en `src/elementos/` con el mismo estilo (formas simples, colores apagados, luz que brilla). Se registra en `src/elementos/index.tsx` y se documenta aquí.

## Etiquetas y cifras (encima del video)

```json
"etiquetas": [{"texto": "SLAVOJ ŽIŽEK", "sub": "filósofo marxista", "en": [x,y,z] | "pantalla": [0.5, 0.4], "estilo": "normal|rojo|azul|dorado|verde", "aparece": "@..", "desaparece": "@..", "tam": 36}],
"cifras": [{"de": 18560, "a": 90000, "t0": "@más", "t1": "@detenidos", "prefijo": "+", "sufijo": "", "unidad": "detenidos", "decimales": 0, "en": [0,3,-10] | "pantalla": [0.5,0.45], "estilo": "grande|normal|azul", "aparece": "@..", "desaparece": "@.."}]
```

- `en` las pega a un punto del mundo, así que se mueven con la cámara. `pantalla` las deja fijas (0 a 1).
- Las cifras cuentan de `de` a `a` entre `t0` y `t1`, al ritmo de la voz. Si la voz dice «más de 90.000», la cifra termina en 90.000 cuando la voz llega al número.
- Si la escena necesita fecha, día o lugar, usa una etiqueta chiquita, por ejemplo «DÍA 3», «AGOSTO 2015» o «ONU».
