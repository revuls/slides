# Bundled animations (copy and adapt)

| File | Idea it teaches | Techniques worth reusing | Params |
|---|---|---|---|
| `_plantilla.js` | Template | Particles, mouse attraction, links, fully commented | `count`, `speed` |
| `red-neuronal.js` | How a neural net propagates a signal | Layers/links, pulses with trails, refractory nodes, labels | `layers`, `names`, `outputs` |
| `ordenacion.js` | Bubble sort | Stateful algorithm stepping, tweened bar positions, counters | `count`, `speed` |
| `llm-wiki-compilar.js` | Compile once, query many times | Pure function of time, phases, moving documents, query path | — |
| `llm-wiki-lint.js` | Self-healing knowledge base | Scanner sweep, issue states (detect → fix), tags | — |
| `ww2-bandos.js` | Countries joining sides over time | Slot layout, side switching, timeline bar with events | — |
| `ww2-frente-oriental.js` | A front line advancing and retreating | Self-drawing curve + area, event labels | — |
| `ww2-dday.js` | D-Day landings | Coast geometry, landing waves, parachutes, counter | — |
| `sol-nacimiento.js` | Solar system formation | Pseudo-3D cloud → disk, ignition flash, orbiting planets | — |
| `sol-orbitas.js` | Orbital periods | Real periods, time acceleration, trails, asteroid belt | — |
| `sol-escala.js` | Planet sizes to scale | Camera pan, shaded spheres, rings | — |
| `luna-fases.js` | Moon phases | Terminator drawing, orbit diagram + inset view | — |
| `elec-circuito.js` | Simple circuit: battery, switch, lamp | Electrons on a closed path, conventional vs real direction, switch phases | — |
| `elec-ohm.js` | Ohm's law V = I·R | Steps of (V, R) with easing, electron speed ∝ I (accumulated offset), V–I line | `at` |
| `elec-serie-paralelo.js` | Series vs parallel (12 V) | Per-segment electron flow with its own current, "remove a receiver" demo, dimmed panels | `at` |
| `elec-alterna.js` | AC: phasor generating a sine, RMS | Rotating vector + sweeping sine, peak/RMS lines, period bracket | `at` |
| `elec-trifasica.js` | Three-phase | Three phasors at 120°, sine trio, sum = 0, line-to-line chord | `at` |
| `elec-transformador.js` | Transformer step-down/step-up | Oscillating flux dots on the core, coil turns crossfade, ratio formula | `at` |
| `guitarra-cuerda.js` | Vibrating string; a fret shortens it (110 → 146.8 → 220 Hz) | Real fret spacing, standing-wave envelope, **sound** on each pluck | `at` |
| `guitarra-afinar.js` | Tuning string by string with a tuner | Needle in cents, **voice whose pitch glides** while the peg turns | `at` |
| `guitarra-tablatura.js` | Reading a tab (C major scale) | Playhead over tab + fretboard in sync, **one pluck per note** | `at` |
| `guitarra-acordes.js` | Chord shapes and finger movement between chords | Fingers interpolated by number, "anchor finger" detection, **strums** | `chords`, `mode`, `bpm`, `at` |
| `guitarra-rasgueo.js` | Strumming in 4/4 (hand never stops) | Pendulum motion crossing on each eighth, metronome, **click + strum** | `pattern`, `bpm`, `at` |
| `mat-enlaces.js` | Ionic, covalent and metallic bonds | Tabs that pin a phase on click, electron sharing/sea | — |
| `mat-estados.js` | States of matter; crystalline vs amorphous | Particle lattice whose agitation follows a draggable temperature bar | `modo` (`temperatura`, `solidos`) |
| `mat-agua.js` | Water P–T phase diagram | Point following paths across phase regions, pointer picks P and T | — |
| `mat-celdilla.js` | Unit cells in 3D (exact geometry) | Drag-to-rotate projection, lattice points → atoms → fractions | `tipo` (`generica`, `bcc`, `fcc`, `hcp`) |
| `mat-hierro.js` | Allotropy of pure iron | Cooling curve with plateaus and the cell of each phase | — |
| `mat-esfuerzos.js` | Tension, compression, bending, torsion, shear | Exaggerated deformation of one body, clickable tabs | — |
| `mat-comportamiento.js` | Elastic, plastic and brittle behaviour | Three specimens under the same load/unload, hover labels | — |
| `mat-traccion.js` | Tensile test of a steel (σ–ε) | Pointer on the curve stretches the specimen, necking | `vista` (`curva`, `fluencia`, `probeta`) |
| `mat-curvas.js` | σ–ε curves of several metals | Curves drawn one by one, legend hover highlight | — |
| `mat-dureza.js` | Brinell, Vickers, Rockwell (and Knoop) | Indenter down → load → release → measure the print | `metodo` (`brinell`, `vickers`, `rockwell`, `todos`) |
| `mat-charpy.js` | Charpy impact test | Real pendulum physics, brittle vs tough swing height | — |
| `mat-fatiga.js` | Fatigue and the S–N curve | Cyclic stress over time, pointer picks the amplitude | — |
| `mat-tecnologicos.js` | Bend and deep-drawing tests | Tool/sheet geometry stepping through the test | `ensayo` (`plegado`, `embuticion`) |
| `mat-equilibrio.js` | Binary alloy phase diagrams | Cooling curves → liquidus/solidus, lever rule, microstructure | `modo` (`curvas`, `construir`, `explorar`) |
| `mat-fec.js` | Iron–carbon diagram | Cooling an alloy through zones and constituents | `secuencia` (% C list) |
| `mat-fundiciones.js` | White, grey and nodular cast iron | Three illustrative microstructures highlighted in turn | — |

The `mat-*` files have Spanish labels and a few fixed accent colors of their own; prefer `api.colors` in new animations.

All of them are pure functions of time with a fade at the end of the loop and a fixed moment for `api.static`.
