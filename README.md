# Explicación de sucesos

Skills para hacer videos que explican noticias y sucesos.

## Ensayo 3D (`plugins/ensayo-3d`)

Hace videos verticales (9:16) al estilo de los ensayos visuales de Fe y Política.

- **Guion:** gancho con una pregunta, cifras concretas, el detonante, una cita, un giro final y el cierre «Envíaselo a ese amigo que…».
- **Imagen:** una metáfora en 3D por frase. Protagonistas de luz que caminan, calles de mercado, la ciudad desde arriba con las calles en rojo, mapas reales con relieve y agua turquesa, velas por muertos, multitudes que se cuentan, fuego con humo, convoyes de noche, celulares con mensajes, calendarios, balanzas y siluetas en un escenario.
- **Luz y color:** cielos con nubes (día, atardecer, ocaso, noche, desierto con polvo), colores vivos y luz cálida.
- **Pantalla:** cifras que cuentan al ritmo de la voz y subtítulos en cajita oscura arriba, con las palabras clave en cian. Sin logo.
- **Sonido:** sin música ni efectos (se ponen en la edición).

### Cómo instalarla

- **En la app de Claude:** descarga `descargas/ensayo-3d.plugin` y ábrelo en el chat de Claude. Sale una tarjeta con el botón para instalar.
- **En Claude Code:** `/plugin marketplace add carlR3/explicacion-de-sucesos` y después `/plugin install ensayo-3d@explicacion-de-sucesos`.

### Qué hay en la carpeta

- `skills/ensayo-3d/SKILL.md`: los pasos que sigue Claude.
- `skills/ensayo-3d/references/`:
  - `guion.md`: cómo se escribe el guion;
  - `metaforas.md`: qué imagen va con cada idea;
  - `escenas.md`: el formato del plan de escenas.
- `skills/ensayo-3d/kit/`:
  - el motor (Remotion + Three.js);
  - las herramientas para transcribir la voz, sincronizar, sacar cuadros de revisión y renderizar;
  - las banderas y la letra;
  - un plan de ejemplo.

El reconocedor de voz (Parakeet TDT v3, de NVIDIA) no va en el repositorio. `kit/preparar.sh` lo baja la primera vez (unos 470 MB).
