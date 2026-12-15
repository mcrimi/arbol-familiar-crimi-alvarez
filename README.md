# Árbol Genealógico Crimi – Alvarez

Árbol genealógico interactivo y mapa de migraciones de la familia Crimi – Alvarez: 133 personas, 13 generaciones (c. 1650 → 2026) y 6 países (Italia, España, Uruguay, Argentina, México y Francia).

**Ver el sitio:** https://mcrimi.github.io/arbol-familiar-crimi-alvarez/

- Portada con seis historias ilustradas y buscador de personas, lugares y documentos
- 🗺️ Mapa de migraciones con «viaje en el tiempo» animado
- 🌳 Árbol por generaciones con filtros por rama, nivel de evidencia y búsqueda
- 👤 Fichas completas de cada persona, con relaciones, datos curiosos, fuentes y misterios abiertos
- 📜 Archivo documental: actas de Portale Antenati y avisos del Boletín Oficial
- 🔍 Misterios por resolver para que la familia ayude

HTML, CSS y JavaScript puros, sin paso de compilación. Privacidad: no se publican números de documento, domicilios actuales ni datos de contacto; el sitio contiene fechas familiares y solicita a los buscadores que no lo indexen. El enlace es público.

## Estado al 14 de diciembre de 2026 (antes de la pausa)

La numeración de generaciones es la del sitio: las niñas, Léa y Eloísa, son la Generación 1, y Mariano es la Generación 2.

### Generación más alta por rama
- **Scampini** (Samarate → Sauce): Generación 13 (c. 1650), solo en un árbol compilado sin fuentes. Los vínculos de las generaciones 7–9 son posibles, con buena evidencia.
- **Crimi / Scalisi / Trecarichi** (Floresta → Cesarò → Centuripe): Generación 9, Santo Crimi × Carmela, confirmados por el acta de defunción de su hijo Giacomo (Cesarò, 1834). Es el límite de los registros civiles; para ir más atrás hacen falta los registros parroquiales anteriores a 1820. Giuseppe Scalisi × Maria Trecarichi llegan a la Generación 8. Todo depende del vínculo Antonino–Rosario, que sigue siendo probable.
- **Guillermo / Álvarez** (Brasil → Uruguay): Generación 8, Federico Guillermo × Leopoldina Araújo y Ramón Santana Álvarez × Victorina Silvera, confirmados.
- **Techera / Olivera / Medina** (Uruguay): Generación 8, Ramón Olivera × Fermina Duarte y Telésforo Medina × Presentación Laiz, confirmados.
- **Torterolo / Berruti** (Altare): Generación 8, confirmada.
- **Vagliviello / Vignapiano**: Generación 5.
- **González / Morales** y **Santiago**: Generación 4.

### Principales pistas abiertas
- **Acta de nacimiento de Isidro Guillermo**: no aparece en los libros de Corrales (2.ª Sección) de 1885–1895 ni en las búsquedas de texto completo. Pudo inscribirse tarde o en otro lugar, por ejemplo en Cerro Largo. Falta leer página por página el registro de 1896–1899.
- **Nombre de «Feliz» (1887)**, hermano de Isidro: todavía se está verificando si es Félix.
- **Muerte de Gaetano Crimi** (entre abril de 1856 y septiembre de 1857): no se encontró en Cesarò ni en 9 pueblos vecinos.
- **Crimi antes de Santo × Carmela**: registros parroquiales de Floresta y Cesarò anteriores a 1820. La pista de los «riveli» de Floresta de 1748 (un Santo, hijo de Giuseppe y Rosa) sigue siendo débil.
- **Padres de Maria Trecarichi y de Giuseppe Scalisi**: sin encontrar.
- **Rosario Crimi**: su acta de defunción de Mar del Plata podría confirmar el vínculo con Antonino.


## Diseño y recursos

La portada y las viñetas son ilustraciones generadas con IA. Las actas y recortes originales siguen en `assets/docs/`. El sitio sirve localmente Newsreader y DM Sans, los iconos Lucide y un mapa de Natural Earth (world-atlas, 1:50 m) en proyección equirectangular. Las licencias se incluyen en `assets/`.

`data.js` conserva la genealogía y las fuentes. `atlas.js` ordena los eventos por año al reproducirlos y permite que haya eventos sin coordenadas. Para probar la web con los iconos SVG externos, ejecutá `python3 -m http.server` en la raíz y abrí `http://localhost:8000/`.
