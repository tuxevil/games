/* ============================================================
   Config del sitio y catálogo de juegos.

   Categorías:
   - "static": juegos estáticos (HTML puro, viven en static/, se sirven con la landing)
   - "local":  juegos con servidor propio (carpeta ignorada + su repo);
               en dev se levantan localmente con systemd, después se
               desplegarán en el servidor prod (cambiar playUrl).

   Para añadir un juego estático: copia el HTML a static/ y añade su entrada.
   Para un juego con servidor: clona su repo en la raíz, añádelo al
   .gitignore y crea su entrada con category "local".
   ============================================================ */

const SITE_CONFIG = {
  /* Analítica: GoatCounter (gratis, privacy-friendly, estática).
     1. Crea una cuenta en https://www.goatcounter.com
     2. Pon tu código aquí, ej: code: "tuxevil"
     Si se deja vacío, no se carga nada. */
  analytics: {
    provider: "goatcounter",
    code: "",
  },
};

const CATEGORIES = [
  { id: "static", label: { es: "JUEGOS ESTÁTICOS", en: "STATIC GAMES" } },
  { id: "local",  label: { es: "SERVIDOR LOCAL · DEV", en: "LOCAL SERVER · DEV" } },
];

const GAMES = [
  /* ---------- estáticos ---------- */
  {
    id: "neon-asteroids",
    name: "NEON ASTEROIDS",
    category: "static",
    tagline: {
      es: "Asteroids neón con estética cyberpunk. Canvas puro, un solo archivo.",
      en: "Neon Asteroids with a cyberpunk look. Pure canvas, single file.",
    },
    desc: {
      es: "Variación cyberpunk del clásico Asteroids: puntuación, niveles y neones sobre fondo oscuro. Todo en un HTML autocontenido, sin dependencias.",
      en: "Cyberpunk take on classic Asteroids: score, levels and neon on a dark background. Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-asteroids.html",
    repoUrl: null,
  },
  {
    id: "neon-stack",
    name: "NEON STACK",
    category: "static",
    tagline: {
      es: "Tetris cyberpunk: encaja piezas, sube de nivel, no te desbordes.",
      en: "Cyberpunk Tetris: fit the pieces, level up, don't overflow.",
    },
    desc: {
      es: "Apilador de bloques estilo Tetris con estética neón/cyberpunk, puntuación y niveles progresivos. Un solo archivo HTML autocontenido.",
      en: "Block-stacking game in the Tetris style with neon/cyberpunk aesthetics, scoring and progressive levels. A single self-contained HTML file.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-stack.html",
    repoUrl: null,
  },
  {
    id: "cyber-invaders",
    name: "CYBER INVADERS",
    category: "static",
    tagline: {
      es: "Space Invaders 2077: oleadas de invasores, niveles y sonidos synth.",
      en: "Space Invaders 2077: waves of invaders, levels and synth sounds.",
    },
    desc: {
      es: "Space Invaders futurista con sprites neón, oleadas, niveles y efectos de sonido sintetizados. Un solo archivo HTML autocontenido.",
      en: "Futuristic Space Invaders with neon sprites, waves, levels and synthesized sound effects. A single self-contained HTML file.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/cyber-invaders.html",
    repoUrl: null,
  },
  {
    id: "neon-pong",
    name: "NEON PONG",
    category: "static",
    tagline: {
      es: "Pong cyberpunk: neones, glitch y una CPU Daemon que no perdona.",
      en: "Cyberpunk Pong: neon, glitch and a CPU Daemon that shows no mercy.",
    },
    desc: {
      es: "Clon de Pong con estética cyberpunk: bola con estela, partículas, screen-shake, sonidos sintetizados con Web Audio y tres dificultades. La IA predice rebotes en las paredes. Primer a 7 gana. Todo en un HTML autocontenido, sin dependencias.",
      en: "Pong clone with a cyberpunk look: trailing ball, particles, screen-shake, Web Audio synth sounds and three difficulties. The AI predicts wall bounces. First to 7 wins. Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-pong.html",
    repoUrl: null,
  },
  {
    id: "neon-breaker",
    name: "NEON BREAKER",
    category: "static",
    tagline: {
      es: "Arkanoid cyberpunk: neón, power-ups y muros que caen con glitch.",
      en: "Cyberpunk Arkanoid: neon, power-ups and walls that fall with glitch.",
    },
    desc: {
      es: "Clon de Arkanoid con estética cyberpunk: ladrillos neón de 1-3 golpes, acero indestructible, power-ups (pala expandible, multibola, cámara lenta, vida extra), combos, niveles progresivos y sonidos sintetizados con Web Audio. Todo en un HTML autocontenido, sin dependencias.",
      en: "Arkanoid clone with a cyberpunk look: neon 1-3 hit bricks, indestructible steel, power-ups (expanded paddle, multiball, slow motion, extra life), combos, progressive levels and Web Audio synth sounds. Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-breaker.html",
    repoUrl: null,
  },
  {
    id: "neon-bomber",
    name: "NEON BOMBER",
    category: "static",
    tagline: {
      es: "Bomberman cyberpunk: bombas en cadena, power-ups y enemigos neón.",
      en: "Cyberpunk Bomberman: chain-reaction bombs, power-ups and neon enemies.",
    },
    desc: {
      es: "Clon de Bomberman con estética cyberpunk: mapa generativo con ladrillos destructibles, bombas en cadena, power-ups (bomba+, llama+, velocidad, escudo), cuatro tipos de enemigos con IA (drone, runner, wisp que atraviesa muros, hunter que te caza), sectores progresivos, vidas extra y sonidos sintetizados con Web Audio. Todo en un HTML autocontenido, sin dependencias.",
      en: "Bomberman clone with a cyberpunk look: generative map with destructible blocks, chain-reaction bombs, power-ups (extra bomb, bigger blast, speed, shield), four AI enemy types (drone, runner, wall-phasing wisp, player-chasing hunter), progressive sectors, extra lives and Web Audio synth sounds. Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-bomber.html",
    repoUrl: null,
  },
  {
    id: "neon-minesweeper",
    name: "NEON MINESWEEPER",
    category: "static",
    tagline: {
      es: "Busca minas cyberpunk: deduce, marca banderas y limpia el sector.",
      en: "Cyberpunk Minesweeper: deduce, flag and clear the sector.",
    },
    desc: {
      es: "Clon de Busca minas con estética cyberpunk: tres dificultades (9×9/10, 16×16/40, 30×16/99), primer click siempre seguro, flood-fill, chord (abrir vecindad con banderas), contador de minas, cronómetro y récords por dificultad en localStorage, sonidos sintetizados con Web Audio, partículas, screen-shake y controles táctiles (mantener para bandera). Todo en un HTML autocontenido, sin dependencias.",
      en: "Minesweeper clone with a cyberpunk look: three difficulties (9×9/10, 16×16/40, 30×16/99), always-safe first click, flood-fill, chording, mine counter, timer and per-difficulty records in localStorage, Web Audio synth sounds, particles, screen-shake and touch controls (hold to flag). Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-minesweeper.html",
    repoUrl: null,
  },
  {
    id: "neon-snake",
    name: "NEON SNAKE",
    category: "static",
    tagline: {
      es: "Snake cyberpunk: devora datos, crece y no te corroas a ti mismo.",
      en: "Cyberpunk Snake: devour data, grow and don't corrode yourself.",
    },
    desc: {
      es: "Clon de Snake con estética cyberpunk: serpiente neón con gradiente magenta→cian, datos (+1) y cores dorados (+5) que caducan, tres dificultades con obstáculos, velocidad progresiva, récord en localStorage, partículas, screen-shake, sonidos sintetizados con Web Audio y controles táctiles (swipe). Todo en un HTML autocontenido, sin dependencias.",
      en: "Snake clone with a cyberpunk look: neon snake with magenta→cyan gradient, data (+1) and golden cores (+5) that expire, three difficulties with obstacles, progressive speed, localStorage record, particles, screen-shake, Web Audio synth sounds and touch controls (swipe). Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-snake.html",
    repoUrl: null,
  },
  {
    id: "neon-tron",
    name: "NEON TRON",
    category: "static",
    tagline: {
      es: "Tron Lightcycles en el Grid: estelas de luz mortales y derezzado.",
      en: "Tron Lightcycles on the Grid: deadly light ribbons and derezzing.",
    },
    desc: {
      es: "Clon de Tron Lightcycles con estética cyberpunk: corre en el Grid dejando estelas de luz mortales, IA Daemon con tres dificultades, modo 2P local, orbe ISO que concede un escudo de una pasada, rondas con velocidad progresiva, derezzado con partículas y screen-shake, sonidos sintetizados con Web Audio (incluido el motor del disco) y controles táctiles (swipe). Primero a 7 gana el Grid, con récord de victoria más rápida en localStorage. Todo en un HTML autocontenido, sin dependencias.",
      en: "Tron Lightcycles clone with a cyberpunk look: race on the Grid leaving deadly light ribbons, Daemon AI with three difficulties, local 2P mode, the ISO orb granting a one-hit shield, rounds with progressive speed, derezzing with particles and screen-shake, Web Audio synth sounds (disc engine hum included) and touch controls (swipe). First to 7 wins the Grid, with a fastest-victory record in localStorage. Everything in one self-contained HTML file, no dependencies.",
    },
    tags: ["Canvas 2D", "Vanilla JS", "Single-file"],
    status: "live",
    playUrl: "./static/neon-tron.html",
    repoUrl: null,
  },

  /* ---------- con servidor (dev local) ---------- */
  {
    id: "asteroids",
    name: "ASTEROIDS",
    category: "local",
    tagline: {
      es: "Arcade espacial wireframe, solo y hasta 4 jugadores en red local.",
      en: "Wireframe space arcade, solo or up to 4 players on a local network.",
    },
    desc: {
      es: "Asteroids clásico con estética cyberpunk/wireframe. Servidor Node.js puro sin dependencias: singleplayer, cooperativo y competitivo. Canvas 2D a 60 fps. En dev corre localmente (servicio systemd, puerto 3000); pendiente de desplegar en el servidor prod.",
      en: "Classic Asteroids with a cyberpunk wireframe look. Pure Node.js server with no dependencies: singleplayer, cooperative and competitive modes. Canvas 2D at 60 fps. Runs locally in dev (systemd service, port 3000); pending deploy to the prod server.",
    },
    tags: ["Canvas 2D", "Node.js", "Multiplayer", "Wireframe"],
    status: "dev",
    playUrl: "http://localhost:3000/", // dev local; cambiar por la URL del prod al desplegar
    repoUrl: "https://github.com/tuxevil/asteroids",
  },
  {
    id: "neon-commando",
    name: "NEON COMMANDO",
    category: "local",
    tagline: {
      es: "Run-and-gun 3D estilo Contra, neón cyberpunk. Motor: draum (three.js + Rapier).",
      en: "Contra-style 3D run-and-gun, cyberpunk neon. Engine: draum (three.js + Rapier).",
    },
    desc: {
      es: "Primer juego 3D del portfolio: run-and-gun lateral estilo Contra con estética wireframe neón, construido con draum/skap y el agente pi. En desarrollo (ver BRIEF.md en su carpeta).",
      en: "First 3D game of the portfolio: side-scrolling Contra-style run-and-gun with neon wireframe aesthetics, built with draum/skap and the pi agent. In development (see BRIEF.md in its folder).",
    },
    tags: ["draum", "three.js", "3D", "Rapier"],
    status: "dev",
    playUrl: null, // pendiente: draum build + despliegue
    repoUrl: null,
  },
];