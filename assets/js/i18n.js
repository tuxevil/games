/* Diccionario i18n ES/EN. ES es el idioma por defecto. */

const I18N = {
  es: {
    "nav.games": "JUEGOS",
    "nav.about": "PROYECTO",
    "hero.subtitle":
      "Arcade, cyberpunk y código puro. Una colección de juegos construidos con Qwen4 y el agente pi.",
    "hero.cta": "[ JUGAR AHORA ]",
    "games.heading": "// JUEGOS",
    "games.sub":
      "Pulsa el número de la tarjeta para jugar. Cada juego tiene su propio repositorio.",
    "about.heading": "// EL PROYECTO",
    "about.body":
      "<p>&gt; showcase de las capacidades del modelo <b>Qwen4</b> para desarrollo de videojuegos, usando el agente <b>pi</b>.</p>" +
      "<p>&gt; sin frameworks: HTML, CSS y JavaScript puro, servido de forma estática.</p>" +
      "<p>&gt; cada juego vive en su propio repo; esta página los centraliza y enlaza.</p>",
    "footer.text": "TUXEVIL//GAMES — hecho con Qwen4 + pi",
    "footer.hints":
      "atajos: [1-9] jugar · [L] idioma · [M] sonido · [J] juegos · [A] proyecto",
    "card.play": "▶ JUGAR",
    "card.repo": "REPO",
    "card.status.dev": "EN DEV",
    "card.status.live": "ONLINE",
    "sound.on": "♪ ON",
    "sound.off": "♪ OFF",
  },
  en: {
    "nav.games": "GAMES",
    "nav.about": "PROJECT",
    "hero.subtitle":
      "Arcade, cyberpunk and pure code. A collection of games built with Qwen4 and the pi agent.",
    "hero.cta": "[ PLAY NOW ]",
    "games.heading": "// GAMES",
    "games.sub":
      "Press the card number to play. Every game has its own repository.",
    "about.heading": "// THE PROJECT",
    "about.body":
      "<p>&gt; a showcase of the <b>Qwen4</b> model's capabilities for video game development, using the <b>pi</b> agent.</p>" +
      "<p>&gt; no frameworks: pure HTML, CSS and JavaScript, served statically.</p>" +
      "<p>&gt; each game lives in its own repo; this page centralizes and links them.</p>",
    "footer.text": "TUXEVIL//GAMES — built with Qwen4 + pi",
    "footer.hints":
      "shortcuts: [1-9] play · [L] language · [M] sound · [J] games · [A] about",
    "card.play": "▶ PLAY",
    "card.repo": "REPO",
    "card.status.dev": "IN DEV",
    "card.status.live": "ONLINE",
    "sound.on": "♪ ON",
    "sound.off": "♪ OFF",
  },
};

function t(key) {
  const lang = localStorage.getItem("tg-lang") === "en" ? "en" : "es";
  return (I18N[lang] && I18N[lang][key]) || I18N.es[key] || key;
}

function applyI18n() {
  document.documentElement.lang =
    localStorage.getItem("tg-lang") === "en" ? "en" : "es";
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    el.textContent = t(el.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-html]").forEach((el) => {
    el.innerHTML = t(el.dataset.i18nHtml);
  });
}