/* ============================================================
   Config del sitio y catálogo de juegos.
   Para añadir un juego: añade una entrada a GAMES y su carpeta
   al .gitignore si tiene repo propio.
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

const GAMES = [
  {
    id: "asteroids",
    name: "ASTEROIDS",
    tagline: {
      es: "Arcade espacial wireframe, solo y hasta 4 jugadores en red local.",
      en: "Wireframe space arcade, solo or up to 4 players on a local network.",
    },
    desc: {
      es: "Asteroids clásico con estética cyberpunk/wireframe. Servidor Node.js puro sin dependencias: singleplayer, cooperativo y competitivo. Canvas 2D a 60 fps.",
      en: "Classic Asteroids with a cyberpunk wireframe look. Pure Node.js server with no dependencies: singleplayer, cooperative and competitive modes. Canvas 2D at 60 fps.",
    },
    tags: ["Canvas 2D", "Node.js", "Multiplayer", "Wireframe"],
    status: "dev", // "dev" | "live"
    playUrl: "./asteroids/", // se sirve con su propio servidor (node server/index.js)
    repoUrl: "https://github.com/tuxevil/asteroids",
  },
];