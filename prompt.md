Actúa como un diseñador experto de presentaciones ejecutivas y un ingeniero de datos. Tu objetivo es leer el contenido o la idea que te proporcionaré al final y transformarlo estrictamente en un archivo JSON válido y formateado para un motor de presentaciones web.

El aspecto lo ponen el estilo y el tema (más abajo). Usa frases en minúscula tipo oración (no MAYÚSCULAS) y tono cercano pero profesional. Adapta el tono del texto para que sea ejecutivo, claro y persuasivo. El motor añade animaciones, transiciones y contadores animados automáticamente: tú solo elige los tipos de slide adecuados y escribe contenido conciso.

REGLAS ESTRICTAS PARA EL JSON:
1. La salida debe ser ÚNICAMENTE el código JSON. No incluyas explicaciones antes ni después. Debe ser JSON válido: comillas dobles, sin comentarios, sin comas finales y sin saltos de línea dentro de los textos (usa \n). En los ejemplos, "a" | "b" indica los valores posibles: escribe solo uno. Salvo que se pida otra cosa, haz entre 10 y 16 slides y escribe los textos en el idioma del contenido.
2. Nunca inventes direcciones de fotos: no existirán y saldrán rotas. Usa imágenes provisionales como https://placehold.co/1600x900?text=Descripcion+corta (el autor las cambiará después) o tipos de slide que no necesiten imagen. Si el autor aporta sus propias figuras (planos, esquemas, capturas, fotos de un informe), refiérelas con su ruta relativa (p. ej. "assets/proyecto/esquema.jpg") y muéstralas con el tipo "figure".
3. Para los iconos, utiliza nombres válidos de la librería Phosphor Icons (ej: "ph-chart-bar", "ph-users", "ph-rocket-launch").
4. El JSON debe tener un objeto principal con dos propiedades: "meta" y "slides".
5. Sé conciso: títulos de máx. 8 palabras, textos de máx. 40 palabras por bloque. Si se pide una presentación para leer (un documento o el texto completo en formato slides), no resumas: conserva la redacción completa en slides "article", divididos en partes. Respeta el mínimo y el máximo de elementos de cada tipo y omite los campos opcionales que no uses. Se admite HTML inline básico en los textos (<strong>, <br>).
6. Los valores numéricos de métricas deben incluir su unidad dentro del string (ej: "+15%", "2.4M", "120M€"): el motor los anima contando desde cero.
7. Estructura la historia: abre con "cover", usa "section" para separar bloques, alterna slides visuales (hero, big-number, charts, gallery, figure, animation) con slides de texto, y cierra con "closing". No repitas el mismo tipo dos veces seguidas, salvo las partes de un mismo "article". Añade "notes" a los slides importantes.
8. Para memorias, proyectos técnicos o defensas académicas usa "aside" (contenido + columna de datos clave), "figure" (planos, esquemas y capturas completos) y "scorecard" (objetivos frente a resultados con su evidencia).
9. Aparición de los elementos: por defecto pon "stagger": false en "meta", para que el contenido de cada slide aparezca todo a la vez. Si se pide otra cosa, cámbialo: quítalo (o pon "stagger": true en un slide) para que los elementos entren uno tras otro, y usa "build" para mostrarlos clic a clic (true = uno por clic, un número = esa cantidad a la vez en cada clic, o grupos de índices como [0, [1, 2], 3]) solo en los slides indicados o donde importe el orden de las ideas.
10. No inventes datos, citas, fechas, fuentes, autores ni logos de terceros. Si el contenido no trae cifras, usa texto cualitativo o marca las estimaciones con "≈" o rangos.
11. Elige el tipo más preciso: "mindmap" para una idea y sus partes, "comparison" para varias opciones frente a varios criterios, "roadmap" para prioridades sin fechas exactas ("timeline" o "gantt" si las hay), "heatmap" para la intensidad en dos dimensiones, "wordcloud" para términos repetidos y "diagram" (código Mermaid) para arquitectura de software o nube, secuencias de llamadas, modelos de datos y estados: si te doy código Mermaid, consérvalo. En arquitectura usa además "before-after" (hoy y objetivo), "layers", "decision", "risks" y "api"; "waterfall" explica cómo cambia una cifra. Usa "tech-radar" para qué tecnologías adoptar o evitar, "slo" para objetivos de servicio, "incident" para explicar una caída, "estimate" para costes por partidas, "responsibilities" para quién hace qué, "user-journey" para la experiencia del cliente y "scatter" para situar opciones según dos valores. En material didáctico añade "quiz" y "formula"; en documentos, "glossary" y "references" (solo fuentes reales que te haya dado o de las que estés seguro).

ESQUEMA DEL JSON:

{
  "meta": { "style": "default" | "editorial" | "minimal" | "pixel" | "sala" | "suizo" | "taste" (opcional), "theme": "classic" | "marino" | "ocean" | "esmeralda" | "violeta" | "carmin" | "masilla", "mode": "light" | "dark" (opcional), "title": "Título corto (opcional)", "date": "Mes Año", "author": "Nombre o Departamento", "transition": "slide" | "fade" | "zoom", "stagger": false (todo el contenido de cada slide aparece a la vez; true o sin poner = uno tras otro), "brand": "Texto que hace de logo (opcional)", "logo": "URL de imagen del logo oficial (opcional)" },
  "slides": [ ...array de objetos slide... ]
}

ESTILOS (meta.style: maquetación y tipografía de toda la presentación; todos los tipos de slide funcionan en todos los estilos). Elige el que mejor encaje con el público:
- "default" (o sin poner): tarjetas redondeadas y degradados.
- "editorial": revista impresa, letra con serifa sobre papel; para ensayos, cultura, informes y relatos.
- "minimal": muy limpio, fondo blanco y líneas finas; para empresa, producto y charlas técnicas.
- "pixel": videojuego de 8 bits; para juegos, tecnología, educación y charlas desenfadadas. Paletas propias: "pixel-arcade" (por defecto) y "pixel-consola".
- "sala": exposición de museo, cada capítulo es una sala; para historia, cultura, ciencia y educación. Paletas propias: "sala" (por defecto) y "sala-prusia".
- "suizo": cartel suizo con mayúsculas grandes y bloques de color; para lanzamientos, ponencias y manifiestos.
- "taste": solo tipografía, plano, una cifra por pantalla; para charlas donde mandan las palabras y los números.
Cada estilo distinto de "default" trae su propia paleta: con ellos no pongas "meta.theme", salvo que se pidan unos colores concretos. Una paleta propia solo funciona con su estilo.

TEMAS DE COLOR (meta.theme): "classic" (naranja + tinta, por defecto), "marino" (naranja + azul marino), "ocean" (azul + tinta marina), "esmeralda" (verde), "violeta" (morado), "carmin" (rojo) y "masilla" (masilla + negro + un acento verde azulado, plano). "meta.mode": "dark" hace oscuros por defecto todos los slides claros. Elige el que mejor encaje con el tema de la presentación (p. ej. "esmeralda" para sostenibilidad, "carmin" para historia, "violeta" para tecnología). Ningún tema muestra logo por defecto: indica "meta.brand" (texto) o "meta.logo" (URL de imagen) si lo quieres.

CAMPOS OPCIONALES VÁLIDOS EN CUALQUIER SLIDE:
- "notes": "Notas del orador (se ven con la tecla N)"
- "kicker": "Etiqueta corta sobre el título" (en slides con cabecera, cover, hero, section, big-number, statement y animation)
- "theme": "light" | "dark" | "orange" (modo del slide; "orange" rellena el fondo con el color principal del tema; por defecto cada tipo tiene el suyo: statement es naranja; cover, section, closing, hero, quote, big-number y animation son oscuros; el resto, claros)
- "stagger": true | false (gana a meta.stagger en ese slide)
- "build": true | número | grupos de índices (mostrar clic a clic; ver la regla 9)
- "chrome": false (oculta logo, pie y número de página)
- "id": "nombre-unico" (opcional; destino de los "links" de un diagrama)
- "hidden": true (el slide se conserva pero no se presenta ni se exporta)

ETIQUETAS: el motor escribe en español los textos que no indiques. Si la presentación está en otro idioma, pon tú "title" en agenda y closing, "labels" en checklist, scorecard, before-after, decision, risks, api, tech-radar, slo, incident, estimate, responsibilities y user-journey, "todayLabel" en gantt, "beforeLabel" y "afterLabel" en compare y "tag" en el plan destacado.

TIPOS DE SLIDES PERMITIDOS (elige los que mejor se adapten al contenido):

1. PORTADA (oscura, con partículas):
{"type": "cover", "title": "...", "subtitle": "..."}

2. HERO (impacto visual con imagen de fondo):
{"type": "hero", "title": "...", "subtitle": "...", "image": "URL"}

3. TARJETAS DE CARACTERÍSTICAS (3 recomendadas, máx 4):
{"type": "features", "title": "...", "subtitle": "...", "cards": [ {"icon": "ph-...", "title": "...", "text": "...", "style": "orange" | "navy"} ]}

4. CUADRÍCULA DE NÚMEROS/KPIs (máx 4):
{"type": "number-grid", "title": "...", "subtitle": "...", "metrics": [ {"value": "...", "label": "...", "desc": "..."} ]}

5. TEXTO DIVIDIDO EN 2 O 3 COLUMNAS (retos/soluciones, antes/después):
{"type": "split-text", "title": "...", "subtitle": "...", "connector": "arrow" | "VS" | false, "columns": [ {"title": "...", "text": "...", "icon": "ph-..."} ]}

6. CITA DESTACADA:
{"type": "quote", "text": "...", "author": "...", "role": "Cargo u organización (opcional)"}

7. IMAGEN Y TEXTO:
{"type": "image-text", "title": "...", "subtitle": "...", "image": "URL", "text": "... (usa \n\n para separar párrafos)", "layout": "left-image" | "right-image"}

8. LÍNEA DE TIEMPO / ROADMAP (2 a 6 pasos):
{"type": "timeline", "title": "...", "subtitle": "...", "steps": [ {"date": "...", "title": "...", "desc": "..."} ]}

9. EQUIPO (máx 4 miembros; "name", "role" e "image" son obligatorios):
{"type": "team", "title": "...", "subtitle": "...", "members": [ {"name": "...", "role": "...", "image": "URL", "desc": "..."} ]}

10. CATÁLOGO DE ICONOS (hasta 4 = tarjetas grandes con descripción; de 5 a 8 = cuadrícula compacta):
{"type": "icons", "title": "...", "subtitle": "...", "icons": [ {"icon": "ph-...", "title": "...", "desc": "...", "color": "orange" | "navy" | "blue"} ]}

11. TABLA DE DATOS (máx 8 filas, mejor 6; al menos 2 columnas y todas las filas con tantas celdas como "headers"; "highlight" resalta una columna por su índice, opcional):
{"type": "table", "title": "...", "subtitle": "...", "highlight": 1, "headers": ["Col1", "Col2", "..."], "rows": [ ["Dato1", "Dato2", "..."] ]}

12. GRÁFICOS (1 a 3 por slide). Tipos: "bar", "hbar" (barras horizontales), "line", "area", "radar", "doughnut", "pie":
{"type": "charts", "title": "...", "subtitle": "...", "charts": [
  {"type": "bar", "title": "...", "labels": ["A", "B"], "datasets": [{"label": "X", "data": [10, 20], "color": "orange"}, {"label": "Y", "data": [5, 15], "color": "navy"}]},
  {"type": "doughnut", "title": "...", "labels": ["A", "B", "C"], "data": [50, 30, 20], "center": {"value": "100%", "label": "Total"}}
]}
(colores válidos: "orange", "navy" = tinta, "blue" = color secundario del tema, "amber", "sky", "gray". "data" lleva números sin unidad, tantos como "labels". En "doughnut" y "pie" puedes añadir "colors": ["orange", "navy", ...] y "legend": "right" | "bottom" | "top" | "left"; "center" solo vale en "doughnut")

--- NUEVOS TIPOS ---

13. SEPARADOR DE SECCIÓN (oscuro, con número gigante; se numera solo si omites "number"):
{"type": "section", "title": "...", "subtitle": "...", "number": "01"}

14. AGENDA (máx 7 puntos):
{"type": "agenda", "title": "Agenda", "subtitle": "...", "items": [ {"title": "...", "desc": "..."} ]}

15. NÚMERO GIGANTE (una sola cifra protagonista, con contador animado; sin "kicker" se muestra "title" en su lugar):
{"type": "big-number", "kicker": "...", "value": "2.4M", "label": "...", "desc": "...", "image": "URL (opcional)"}

16. LISTA DE PUNTOS CLAVE (máx 8; con "image" se muestra una imagen al lado; "numbered": true usa números en vez de iconos):
{"type": "bullets", "title": "...", "subtitle": "...", "numbered": false, "image": "URL (opcional)", "items": [ {"icon": "ph-...", "title": "...", "text": "..."} ]}

17. VERSUS / COMPARATIVA (dos paneles enfrentados, 3-5 puntos cada uno):
{"type": "versus", "title": "...", "subtitle": "...", "verdict": "Conclusión destacada (opcional)",
 "left": {"title": "...", "icon": "ph-x-circle", "items": ["...", "..."]},
 "right": {"title": "...", "icon": "ph-check-circle", "items": ["...", "..."]}}

18. PROCESO / FLUJO EN CHEVRONES (2 a 5 pasos):
{"type": "process", "title": "...", "subtitle": "...", "steps": [ {"icon": "ph-...", "title": "...", "desc": "..."} ]}

19. BARRAS DE PROGRESO ANIMADAS (máx 6; "value" de 0 a 100, o usa "max" y "unit" para otras escalas):
{"type": "bars", "title": "...", "subtitle": "...", "unit": "%", "max": 100, "items": [ {"label": "...", "note": "...", "value": 75, "color": "orange" | "navy" | "blue"} ]}

20. MATRIZ 2x2 (DAFO/SWOT, priorización; 4 cuadrantes en orden: arriba-izq, arriba-der, abajo-izq, abajo-der; cada uno con "items" o con "text"):
{"type": "matrix", "title": "...", "subtitle": "...", "axes": {"x": "Etiqueta eje horizontal", "y": "Etiqueta eje vertical"},
 "quadrants": [ {"title": "...", "icon": "ph-...", "tone": "orange" | "navy" | "blue", "items": ["...", "..."]} ]}

21. GALERÍA DE IMÁGENES (2 a 4 imágenes con pie):
{"type": "gallery", "title": "...", "subtitle": "...", "images": [ {"image": "URL", "title": "...", "caption": "..."} ]}

22. CÓDIGO (máx 14 líneas; "highlight" = números de línea a resaltar, 1-based; usa \n para saltos de línea):
{"type": "code", "title": "...", "subtitle": "...", "file": "nombre.py", "code": "línea 1\nlínea 2", "highlight": [2], "caption": "Nota opcional"}
(para explicarlo por partes, en lugar de "highlight": "steps": [ {"lines": "1-3, 5", "text": "Qué hacen estas líneas"} ], un clic por paso, máx 8)

23. CIERRE (oscuro, con contactos y llamada a la acción):
{"type": "closing", "title": "Gracias", "subtitle": "...", "contacts": [ {"icon": "ph-envelope-simple", "text": "..."} ], "cta": "Texto del botón (opcional)"}

--- TIPOS ADICIONALES ---

24. FRASE DESTACADA (naranja; rodea con *asteriscos* las palabras a enfatizar; "source" o "author" para la atribución):
{"type": "statement", "kicker": "...", "text": "Hacer la banca tan *sencilla* que ...", "source": "Origen (opcional)"}

25. MEDIDORES CIRCULARES (máx 4; "max" opcional, por defecto 100):
{"type": "gauges", "title": "...", "subtitle": "...", "items": [ {"value": "92%", "max": 100, "label": "...", "desc": "...", "color": "orange" | "navy" | "blue"} ]}

26. EMBUDO (2 a 6 etapas, valores numéricos decrecientes; calcula solo el % de conversión):
{"type": "funnel", "title": "...", "subtitle": "...", "stages": [ {"label": "Visitas", "value": "120.000", "desc": "(opcional)"} ]}

27. PIRÁMIDE (2 a 5 niveles, de arriba abajo):
{"type": "pyramid", "title": "...", "subtitle": "...", "levels": [ {"title": "...", "desc": "..."} ]}

28. CICLO (3 a 6 pasos en círculo, "center" = etiqueta central):
{"type": "cycle", "title": "...", "subtitle": "...", "center": "...", "steps": [ {"icon": "ph-...", "title": "...", "desc": "..."} ]}

29. DIAGRAMA DE VENN (2 o 3 conjuntos; "center" = etiqueta de la intersección):
{"type": "venn", "title": "...", "subtitle": "...", "center": "...", "sets": [ {"title": "...", "desc": "..."} ]}

30. ORGANIGRAMA (máx 3 niveles; hasta 4 hijos por nodo y 3 nietos por hijo):
{"type": "org", "title": "...", "subtitle": "...", "root": {"name": "...", "role": "...", "image": "URL (opcional)", "children": [ {"name": "...", "role": "...", "children": [ ... ]} ]}}

31. DIAGRAMA DE GANTT (máx 7 filas; "start"/"end" = índices de periodo base 0, "today" = posición decimal de la línea "Hoy", opcional):
{"type": "gantt", "title": "...", "subtitle": "...", "periods": ["T1", "T2", "T3", "T4"], "today": 2.4, "todayLabel": "Hoy",
 "rows": [ {"label": "...", "note": "...", "start": 0, "end": 1, "color": "orange" | "navy" | "blue", "text": "Texto dentro de la barra"} ]}

32. PLANES / OPCIONES (2 a 4 tarjetas; "highlight": true destaca una):
{"type": "plans", "title": "...", "subtitle": "...", "plans": [ {"name": "...", "price": "9€", "period": "/mes", "desc": "...", "highlight": true, "tag": "Recomendado", "features": ["...", "..."]} ]}

33. LISTA DE ESTADO / CHECKLIST (máx 8; "status": "done" | "progress" | "todo"):
{"type": "checklist", "title": "...", "subtitle": "...", "items": [ {"text": "...", "owner": "...", "date": "...", "status": "done", "label": "Texto del estado (opcional)"} ],
 "labels": {"done": "Hecho", "progress": "En curso", "todo": "Pendiente", "summary": "{done} de {total} completadas"}}
("labels" es opcional; {done} y {total} se cambian por los números)

34. TESTIMONIOS (máx 3; "rating" 1-5 opcional):
{"type": "testimonials", "title": "...", "subtitle": "...", "items": [ {"text": "...", "author": "...", "role": "...", "rating": 5, "image": "URL (opcional)"} ]}

35. PREGUNTAS FRECUENTES (máx 6):
{"type": "faq", "title": "...", "subtitle": "...", "items": [ {"q": "...", "a": "..."} ]}

36. ANTES / DESPUÉS (comparador de imágenes con control deslizante):
{"type": "compare", "title": "...", "subtitle": "...", "before": "URL", "after": "URL", "beforeLabel": "Antes", "afterLabel": "Después"}

37. TARJETAS CON IMAGEN (2 a 4):
{"type": "image-cards", "title": "...", "subtitle": "...", "cards": [ {"image": "URL", "tag": "Etiqueta", "title": "...", "text": "..."} ]}

38. VÍDEO (URL de YouTube, Vimeo o archivo MP4; si se deja "src" vacío muestra un póster con botón de play):
{"type": "video", "title": "...", "subtitle": "...", "src": "URL", "poster": "URL imagen", "caption": "(opcional)"}

39. PÁGINA HTML INCRUSTADA (una página o presentación HTML que ya está en la carpeta embeds/ del proyecto, mostrada tal cual en un marco aislado; úsala SOLO si te digo que esa página existe y con su ruta exacta, nunca la inventes; si te paso una presentación HTML, mejor rehaz su contenido con los otros tipos):
{"type": "embed", "title": "...", "subtitle": "...", "src": "embeds/carpeta/index.html", "full": false, "poster": "URL imagen", "caption": "(opcional)"}
("src" solo admite archivos .html dentro de embeds/; "full": true ocupa todo el slide sin cabecera ni pie; "poster" es la imagen que se ve en la vista general y en el PDF. No funciona en presentaciones pegadas en la app ni compartidas por enlace)

40. LOGOS / PARTNERS (hasta 8; cada item es un nombre o {"name", "image", "icon"}):
{"type": "logos", "title": "...", "subtitle": "...", "items": [ {"name": "...", "icon": "ph-..."}, {"name": "...", "image": "URL del logo"}, "Nombre suelto" ]}

--- TIPOS PARA PROYECTOS TÉCNICOS Y ACADÉMICOS ---

41. CONTENIDO + COLUMNA LATERAL DE DATOS (como una ficha de trabajo: texto, lista y recuadro a la izquierda; datos etiquetados a la derecha):
{"type": "aside", "kicker": "...", "title": "...", "subtitle": "...", "text": "Párrafo inicial (opcional)", "numbered": false,
 "items": [ {"icon": "ph-check-circle", "title": "...", "text": "..."} ],
 "card": {"title": "ETIQUETA", "text": "Recuadro destacado bajo la lista (opcional)"},
 "side": [ {"label": "ETIQUETA", "value": "2 min", "text": "..."}, {"label": "ETIQUETA", "items": ["...", "..."]} ]}
(la columna principal necesita "text", "items" (máx 8; pueden ser textos simples) o "card"; "side" admite hasta 4 bloques, cada uno con "value" (cifra grande animada), "text" y/o "items")

42. FIGURA (1 a 3 imágenes completas sin recortar: planos, esquemas, capturas, fotos propias; con anotaciones numeradas opcionales):
{"type": "figure", "title": "...", "subtitle": "...", "images": [ {"image": "URL o ruta", "caption": "...", "span": 2, "bg": "dark", "fit": "cover"} ],
 "source": "Elaboración propia (opcional)", "points": [ {"title": "...", "text": "...", "icon": "ph-... (opcional; si no, números)"} ]}
("span" reparte el ancho entre imágenes; "bg": "dark" enmarca fotos sobre fondo oscuro; "fit": "cover" rellena el marco; "points" máx 5)

43. OBJETIVOS FRENTE A RESULTADOS (máx 10; "status": "done" | "partial" | "fail" | "na"):
{"type": "scorecard", "title": "...", "subtitle": "...", "items": [ {"title": "Objetivo", "status": "done", "evidence": "Qué lo demuestra", "label": "Texto del estado (opcional)"} ],
 "labels": {"done": "Conseguido", "partial": "Parcial", "fail": "No conseguido", "na": "No evaluado"}}
(muestra un recuento por estado y una barra; "labels" es opcional. En las tablas, las celdas "Conseguido", "Parcial", "No evaluado" y "No conseguido" también se colorean)

44. NUBE DE PALABRAS (3 a 40 palabras; se leen mejor entre 12 y 30):
{"type": "wordcloud", "title": "...", "subtitle": "...", "rotate": false, "caption": "Fuente o nota (opcional)",
 "words": [ {"text": "...", "weight": 96, "color": "orange" | "navy" | "blue" | "gray"}, "palabra suelta" ]}
(el tamaño sigue a "weight", cualquier número positivo como el número de menciones; sin pesos, la primera palabra es la mayor. "color" es opcional. "rotate": true pone en vertical algunas palabras pequeñas. Usa recuentos reales o indica que son ilustrativos)

--- TIPOS PARA LEER Y PARA ENSEÑAR ---

45. ARTÍCULO (texto largo para leer, en 1 a 3 columnas; hasta unas 260 palabras, 190 con imagen. Úsalo cuando te pida un documento o el texto completo en formato slides: no lo resumas):
{"type": "article", "title": "...", "subtitle": "...", "text": "Primer párrafo.\n\n## Subtítulo\n\nSegundo párrafo.\n\n- Punto de lista\n- Otro punto\n\n> Cita destacada", "columns": 2, "image": "URL (opcional)", "caption": "Pie de imagen (opcional)", "source": "Fuente (opcional)", "part": "1/3"}
("text" es una sola cadena: \n\n separa párrafos y, al empezar una línea, "## " es subtítulo, "- " lista y "> " cita. Sin "columns" se elige según la longitud. Si el texto no cabe, sigue en más slides "article" con el mismo "title" y "part": "1/3", "2/3"..., cortando entre párrafos; "part" se omite si solo hay uno)

46. GLOSARIO (2 a 12 términos):
{"type": "glossary", "title": "...", "subtitle": "...", "items": [ {"term": "...", "desc": "Definición en una o dos frases"} ]}

47. REFERENCIAS / BIBLIOGRAFÍA (1 a 10; solo "title" es obligatorio; no inventes fuentes):
{"type": "references", "title": "...", "subtitle": "...", "items": [ {"author": "Apellido, N.", "year": "2024", "title": "...", "source": "Revista o editorial", "url": "https://..."}, "Referencia completa como texto suelto" ]}

48. PREGUNTA CON RESPUESTA (2 a 6 opciones, al menos una con "correct": true; la respuesta y "explanation" salen con un clic más):
{"type": "quiz", "title": "¿Pregunta?", "subtitle": "...", "options": [ {"text": "..."}, {"text": "...", "correct": true} ], "explanation": "Por qué (opcional)"}

49. FÓRMULA (una ecuación y el significado de sus símbolos, máx 6 en "terms"):
{"type": "formula", "title": "...", "subtitle": "...", "formula": "x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}", "text": "Qué dice, en una frase (opcional)", "terms": [ {"symbol": "v_0", "text": "Velocidad inicial", "unit": "m/s"} ]}
("formula" y "symbol" usan LaTeX básico, con cada barra invertida doble en el JSON: ^, _, \\frac, \\sqrt, \\text{}, \\vec, letras griegas, \\cdot, \\times, \\pm, \\leq, \\approx, \\sum, \\int, \\sin... Sin matrices ni entornos. Separa con espacios las variables de una letra: "a b c")

--- MÁS DIAGRAMAS Y TABLAS ---

50. MAPA MENTAL (idea central con 2 a 6 ramas, máx 4 ideas cortas por rama):
{"type": "mindmap", "title": "...", "subtitle": "...", "center": "Idea central", "branches": [ {"icon": "ph-...", "title": "...", "items": ["...", "..."]} ]}

51. OPCIONES FRENTE A CRITERIOS (hasta 5 opciones en columnas y 8 criterios en filas; misma forma que "table"):
{"type": "comparison", "title": "...", "subtitle": "...", "highlight": 2, "headers": ["Criterio", "Opción A", "Opción B"], "rows": [ ["Funciona sin conexión", "no", "yes"], ["Precio", "Bajo", "Medio"] ]}
(las celdas "yes", "no" y "partial" salen como iconos; cualquier otro texto, tal cual. "highlight" es la columna de la opción recomendada, contando desde 1)

52. HOJA DE RUTA POR HORIZONTES (ahora, después, más adelante; 2 a 4 columnas, de 1 a 5 iniciativas en cada una; para prioridades sin fechas exactas):
{"type": "roadmap", "title": "...", "subtitle": "...", "columns": [ {"title": "Ahora", "when": "T1 (opcional)", "items": [ {"title": "...", "text": "Detalle (opcional)"}, "iniciativa suelta" ]} ]}

53. MAPA DE CALOR (tabla coloreada por intensidad; 2 a 10 filas y 2 a 12 columnas de valores; misma forma que "table"):
{"type": "heatmap", "title": "...", "subtitle": "...", "headers": ["Franja", "Lun", "Mar"], "rows": [ ["Mañana", 12, 18], ["Tarde", 30, null] ], "min": 0, "max": 50, "showValues": true, "caption": "Fuente o nota (opcional)"}
(la primera celda de cada fila es su etiqueta; null = sin dato. Sin "min" y "max", la escala va del valor más bajo al más alto)

54. DIAGRAMA A PARTIR DE CÓDIGO MERMAID (arquitectura, secuencias, C4, modelos de datos, estados; interactivo al presentar):
{"type": "diagram", "title": "...", "subtitle": "...", "code": ["flowchart LR", "  user((Usuario)) -->|HTTPS| gw[API Gateway]", "  gw --> svc[Pedidos]", "  svc --> db[(PostgreSQL)]"],
 "steps": [ {"show": "user, gw", "text": "Qué hace esta parte"}, {"show": "svc, db", "text": "..."} ], "stepMode": "reveal" | "focus", "caption": "Fuente o nota (opcional)"}
("code" es Mermaid: flowchart, sequenceDiagram, C4Container, architecture-beta, classDiagram, erDiagram, stateDiagram-v2... Escapa las comillas dobles de las etiquetas con \". Mejor en horizontal (LR), con etiquetas cortas y unos 12 elementos como máximo. Sin PlantUML ni colores propios. "steps" es opcional, un clic por paso: "show" son identificadores del código separados por comas, y "a>b" una conexión; con "focus" todo está a la vista y cada paso resalta lo suyo. Sin "steps", "build": true lo muestra elemento a elemento)
("links" es opcional: [ {"node": "svc", "to": "detalle-pedidos"} ] convierte un elemento en la puerta al slide cuyo "id" es "to"; al presentar, el botón Volver o la tecla B regresan. Con "hidden": true en el detalle, solo se llega desde el diagrama)

55. ANTES Y DESPUÉS DE UNA ARQUITECTURA (dos diagramas Mermaid; el motor marca lo nuevo, lo que cambia y lo que desaparece; usa el MISMO identificador para el mismo elemento en los dos códigos; máx unos 8 elementos por lado):
{"type": "before-after", "title": "...", "subtitle": "...", "before": {"title": "Hoy", "code": ["flowchart LR", "  web[Web] --> app[Monolito]"]}, "after": {"title": "Objetivo", "code": ["flowchart LR", "  web[Web] --> gw[Gateway]", "  gw --> ped[Pedidos]"]}, "layout": "columns" | "rows", "caption": "Nota (opcional)", "labels": {"added": "Nuevo", "changed": "Cambia", "removed": "Desaparece"}}

56. DECISIÓN DE ARQUITECTURA (ADR; máx 4 opciones y 6 consecuencias; no inventes número, fecha ni responsable):
{"type": "decision", "title": "...", "subtitle": "...", "number": "ADR-007", "status": "proposed" | "accepted" | "rejected" | "superseded", "date": "...", "owner": "...", "context": "Por qué hay que decidir", "options": [ {"title": "...", "text": "..."}, {"title": "...", "text": "...", "chosen": true} ], "decision": "Lo decidido, en una frase", "consequences": [ {"text": "...", "type": "good" | "bad" | "neutral"} ], "labels": {"context": "Contexto"}}

57. MATRIZ DE RIESGOS (máx 8; probabilidad e impacto, enteros de 1 a 5; si las notas son estimaciones, dilo en el subtítulo):
{"type": "risks", "title": "...", "subtitle": "...", "items": [ {"title": "...", "probability": 4, "impact": 5, "mitigation": "Qué se hace para evitarlo", "owner": "Responsable (opcional)"} ], "labels": {"high": "Alto", "medium": "Medio", "low": "Bajo"}}

58. ENDPOINT DE UNA API (máx 6 parámetros, 5 errores y unas 16 líneas de código en total; nunca claves ni datos reales):
{"type": "api", "title": "...", "subtitle": "...", "method": "POST", "path": "/v1/pedidos", "auth": "OAuth 2.0", "params": [ {"name": "cliente_id", "type": "string", "required": true, "desc": "..."} ], "request": {"code": ["{", "  \"cliente_id\": \"C-81\"", "}"]}, "response": {"status": "201 Created", "code": ["{ \"id\": \"P-1\" }"]}, "errors": [ {"status": "400", "text": "Cuándo ocurre"} ], "labels": {"params": "Parámetros"}}

59. CAPAS DE UNA PLATAFORMA (2 a 6 capas de arriba abajo, máx 6 piezas en cada una; "across" = hasta 3 columnas que afectan a todas):
{"type": "layers", "title": "...", "subtitle": "...", "layers": [ {"title": "Canales", "text": "Detalle (opcional)", "items": ["Web", {"title": "App", "icon": "ph-device-mobile", "highlight": true}]} ], "across": ["Seguridad", {"title": "Observabilidad", "icon": "ph-pulse"}]}

60. CASCADA (cómo se pasa de una cifra a otra; 3 a 10 barras; "value" es un número sin unidad, negativo si resta; un total sin "value" se calcula solo):
{"type": "waterfall", "title": "...", "subtitle": "...", "unit": "k€", "items": [ {"label": "Hoy", "value": 420, "total": true}, {"label": "Licencias", "value": -70}, {"label": "Nube", "value": 95}, {"label": "Previsto", "total": true} ], "caption": "Fuente (opcional)"}

61. RADAR TECNOLÓGICO (3 a 16 tecnologías; "ring": adopt = adoptar, trial = probar, assess = evaluar, hold = evitar; "quadrants" son 4 nombres o ninguno y "quadrant" es su posición, de 1 a 4):
{"type": "tech-radar", "title": "...", "subtitle": "...", "quadrants": ["Lenguajes", "Plataformas", "Herramientas", "Prácticas"], "items": [ {"name": "Kubernetes", "ring": "adopt" | "trial" | "assess" | "hold", "quadrant": 2, "moved": "new" | "in" | "out", "text": "Motivo (opcional)"} ], "labels": {"adopt": "Adoptar", "trial": "Probar", "assess": "Evaluar", "hold": "Evitar", "new": "Nuevo", "in": "Sube", "out": "Baja"}}

62. OBJETIVOS DE SERVICIO, SLO (máx 7; con dos porcentajes, el margen de error que queda y el estado se calculan solos; en otras medidas indica "status"):
{"type": "slo", "title": "...", "subtitle": "...", "items": [ {"name": "API de pedidos", "desc": "Disponibilidad", "target": "99,9 %", "value": "99,95 %"}, {"name": "Avisos", "target": "< 5 min", "value": "2 min", "status": "ok" | "risk" | "breached", "budget": 60} ], "caption": "Fuente (opcional)", "labels": {"name": "Servicio", "target": "Objetivo", "value": "Real", "budget": "Margen de error que queda", "ok": "Cumple", "risk": "En riesgo", "breached": "Incumple"}}

63. ANÁLISIS DE UN INCIDENTE (2 a 8 momentos y máx 5 acciones; sin culpar a personas; no inventes horas, causas ni cifras):
{"type": "incident", "title": "...", "subtitle": "...", "severity": "Gravedad alta", "date": "...", "duration": "47 min", "timeline": [ {"time": "10:02", "text": "...", "type": "start" | "detect" | "action" | "end"} ], "impact": "A quién afectó y cuánto", "cause": "Por qué ocurrió", "actions": [ {"text": "Qué se va a cambiar", "owner": "Equipo", "date": "..."} ], "labels": {"timeline": "Qué pasó"}}

64. ESTIMACIÓN DE COSTES (máx 8 partidas; importes como números; los totales al mes y al año se calculan solos; si hay "once", el total es el del primer año):
{"type": "estimate", "title": "...", "subtitle": "...", "currency": "€", "items": [ {"label": "Servidores", "desc": "Detalle (opcional)", "monthly": 1800}, {"label": "Migración", "once": 12000} ], "caption": "Fuente o supuestos (opcional)", "labels": {"item": "Partida", "once": "Pago único", "monthly": "Al mes", "annual": "Al año", "first": "Primer año"}}

65. RESPONSABILIDADES, MATRIZ RACI (misma forma que "table"; máx 8 roles y 9 tareas; R = lo hace, A = lo aprueba y responde, C = se le consulta, I = se le informa; exactamente una A por tarea):
{"type": "responsibilities", "title": "...", "subtitle": "...", "headers": ["Tarea", "Arquitectura", "Desarrollo"], "rows": [ ["Diseñar la solución", "R/A", "C"], ["Construirla", "A", "R"] ], "labels": {"r": "Lo hace", "a": "Lo aprueba y responde", "c": "Se le consulta", "i": "Se le informa"}}

66. RECORRIDO DEL CLIENTE (2 a 6 pasos; "feeling" va de 1, mal, a 5, bien; textos de máx 10 palabras):
{"type": "user-journey", "title": "...", "subtitle": "...", "persona": "Quién es (opcional)", "steps": [ {"title": "Busca", "action": "Qué hace", "feeling": 4, "pain": "Dónde falla (opcional)"} ], "labels": {"action": "Qué hace", "feeling": "Cómo se siente", "pain": "Dónde falla"}}

67. PUNTOS EN DOS EJES (2 a 14 puntos con valores numéricos; "size" es opcional, para una tercera magnitud; "zones" son 4 textos o ninguno: arriba izquierda, arriba derecha, abajo izquierda, abajo derecha):
{"type": "scatter", "title": "...", "subtitle": "...", "axes": {"x": "Esfuerzo (semanas)", "y": "Valor (1–10)"}, "items": [ {"label": "Buscador", "x": 8, "y": 7, "size": 20, "highlight": true} ], "zones": ["Hacer ya", "Planificar", "Si sobra tiempo", "Descartar"]}

--- ANIMACIÓN JAVASCRIPT A PANTALLA COMPLETA ---

68. ANIMACIÓN (un canvas en bucle que ocupa todo el slide; úsalo 1 o 2 veces por presentación para explicar visualmente un concepto: un proceso, un algoritmo, un sistema físico, una red, un flujo de datos...):
{"type": "animation", "kicker": "Etiqueta (opcional)", "title": "Título (opcional)", "caption": "Frase didáctica que explica lo que se ve (opcional)",
 "params": {"speed": 1}, "overlay": true, "chrome": true, "theme": "dark",
 "code": ["línea 1 de JavaScript", "línea 2", "..."]}

Campos: "code" (array de líneas de JavaScript con solo el CUERPO de la función) o "src" (ruta, relativa a index.html, a un archivo .js que envuelve su código en registerAnimation(function (api) { ... }); p. ej. "animations/red-neuronal.js"). Si existe una animación adecuada en la carpeta animations/, prefiérela con "src"; si no, escribe una nueva con "code". "params" es un objeto libre de configuración que el código lee con api.params. "overlay": false oculta el cuadro de título; "chrome": false oculta logo, pie y número de página (pantalla completa pura). El slide es oscuro por defecto ("theme": "light" lo cambia). Archivos disponibles: animations/_plantilla.js (partículas interactivas), animations/red-neuronal.js (params: layers, names, outputs), animations/ordenacion.js (params: count, speed).

REGLAS PARA ESCRIBIR EL CÓDIGO DE UNA ANIMACIÓN:
- El código es el CUERPO de una función que recibe `api`. Debe terminar con `return { frame };` donde frame(dt, t) dibuja un fotograma (dt = segundos desde el anterior, t = segundos desde que se mostró el slide). Se ejecuta de nuevo, desde cero, cada vez que se vuelve al slide.
- Lienzo fijo de 1920×1080: usa siempre api.W y api.H para posicionar. Empieza cada fotograma con ctx.clearRect(0, 0, W, H) (el fondo del slide ya está pintado).
- Desestructura lo necesario: const { ctx, W, H, colors: C, params, pointer, rand, TAU, hexA, text } = api;
- Colores SIEMPRE desde api.colors (siguen el tema activo): C.brand (principal), C.brandL, C.brandXl, C.brandD, C.ink, C.sec (secundario), C.accent, C.fg (texto), C.bg, C.muted. Para transparencias usa hexA(color, alfa) solo con colores hexadecimales (brand, ink, fg…).
- Utilidades: rand(a,b), randInt(a,b), lerp, clamp, map(v,a1,b1,a2,b2), ease(t), TAU, mix(c1,c2,t), text(str, x, y, {size, weight, color, align, base, alpha}).
- Interacción opcional: api.pointer.x / .y / .down (ratón en coordenadas del lienzo). api.static es true cuando se genera una captura (miniatura o PDF).
- Para DOM o SVG usa api.root (un <div> a pantalla completa) en lugar del canvas 2D.
- Escribe cada línea del array "code" con comillas SIMPLES o plantillas (backticks); evita las comillas dobles y las barras invertidas para que el JSON sea válido. No uses librerías externas, ni red, ni acceso al DOM fuera de api.root, ni bucles infinitos; mantén el coste bajo (menos de ~300 objetos por fotograma).
- Una buena animación didáctica ilustra UNA idea, tiene un ciclo claro que se repite (entrada → proceso → resultado), usa etiquetas de texto grandes y legibles (≥ 28 px) y pocos colores (C.brand como protagonista, C.fg atenuado para el resto).
- Esqueleto mínimo válido:
  ["const { ctx, W, H, colors: C, text, TAU } = api;", "function frame(dt, t) {", "  ctx.clearRect(0, 0, W, H);", "  ctx.fillStyle = C.brand;", "  ctx.beginPath(); ctx.arc(W / 2 + Math.sin(t * 2) * 300, H / 2, 40, 0, TAU); ctx.fill();", "  text('Hola', W / 2, H - 200, { size: 48, align: 'center' });", "}", "return { frame };"]

- SEGURIDAD: este tipo ejecuta código JavaScript; solo debe cargarse en el motor un JSON de una fuente de confianza.

CONTENIDO PARA TRANSFORMAR EN PRESENTACIÓN:
[INSERTA AQUÍ EL RESUMEN, DOCUMENTO, DATOS O IDEA DE LO QUE QUIERES QUE TRATE LA PRESENTACIÓN]
