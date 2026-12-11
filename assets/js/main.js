/* Landing lógica: render de tarjetas, i18n, atajos, analítica. */

(function main() {
  const grid = document.getElementById("games-container");

  /* ---------- tarjetas de juegos ---------- */
  function cardFor(game) {
    const lang = localStorage.getItem("tg-lang") === "en" ? "en" : "es";
    const num = GAMES.indexOf(game) + 1;
    const card = document.createElement("article");
    card.className = "card";
    card.innerHTML = `
      <div class="card-head">
        <span class="card-idx">${String(num).padStart(2, "0")}</span>
        <h3>${game.name}</h3>
        <span class="badge ${game.status}">${t(`card.status.${game.status}`)}</span>
      </div>
      <p class="tagline"></p>
      <p class="desc"></p>
      <ul class="tags">${game.tags.map((tg) => `<li>${tg}</li>`).join("")}</ul>
      <div class="card-actions">
        ${game.playUrl
          ? `<a class="btn primary" href="${game.playUrl}">${t("card.play")}</a>`
          : `<span class="btn primary disabled">${t("card.play")}</span>`}
        ${game.repoUrl ? `<a class="btn" href="${game.repoUrl}" target="_blank" rel="noopener">${t("card.repo")}</a>` : ""}
      </div>`;
    card.querySelector(".tagline").textContent = game.tagline[lang];
    card.querySelector(".desc").textContent = game.desc[lang];
    return card;
  }

  function renderGames() {
    grid.innerHTML = "";
    const lang = localStorage.getItem("tg-lang") === "en" ? "en" : "es";
    CATEGORIES.forEach((cat) => {
      const games = GAMES.filter((g) => g.category === cat.id);
      if (!games.length) return;
      const title = document.createElement("h3");
      title.className = "cat-title";
      title.textContent = `// ${cat.label[lang]}`;
      grid.appendChild(title);
      const catGrid = document.createElement("div");
      catGrid.className = "grid";
      games.forEach((g) => catGrid.appendChild(cardFor(g)));
      grid.appendChild(catGrid);
    });
  }

  /* ---------- idiomas ---------- */
  function setLang(lang) {
    localStorage.setItem("tg-lang", lang);
    document.getElementById("lang-toggle").textContent =
      lang === "en" ? "EN" : "ES";
    applyI18n();
    renderGames();
  }

  document.getElementById("lang-toggle").addEventListener("click", () => {
    Sound.click();
    setLang(localStorage.getItem("tg-lang") === "en" ? "es" : "en");
  });

  /* ---------- sonido ---------- */
  function refreshSoundBtn() {
    document.getElementById("sound-toggle").textContent = Sound.enabled
      ? t("sound.on")
      : t("sound.off");
  }

  document.getElementById("sound-toggle").addEventListener("click", () => {
    Sound.toggle();
    refreshSoundBtn();
  });

  /* ---------- sonidos hover/click en enlaces y tarjetas ---------- */
  document.addEventListener("mouseover", (e) => {
    if (e.target.closest("a, .card")) Sound.hover();
  });
  document.addEventListener("click", (e) => {
    if (e.target.closest("a, button")) Sound.click();
  });

  /* ---------- atajos de teclado ---------- */
  document.addEventListener("keydown", (e) => {
    if (e.target.matches("input, textarea") || e.metaKey || e.ctrlKey) return;
    const k = e.key.toLowerCase();
    if (/^[1-9]$/.test(k)) {
      const game = GAMES[Number(k) - 1];
      if (game) { Sound.confirm(); window.location.href = game.playUrl; }
    } else if (k === "l") {
      setLang(localStorage.getItem("tg-lang") === "en" ? "es" : "en");
    } else if (k === "m") {
      Sound.toggle();
      refreshSoundBtn();
    } else if (k === "j") {
      document.getElementById("games").scrollIntoView({ behavior: "smooth" });
    } else if (k === "a") {
      document.getElementById("about").scrollIntoView({ behavior: "smooth" });
    }
  });

  /* ---------- analítica (GoatCounter, opcional) ---------- */
  function initAnalytics() {
    const a = SITE_CONFIG.analytics;
    if (!a || a.provider !== "goatcounter" || !a.code) return;
    const s = document.createElement("script");
    s.async = true;
    s.dataset.goatcounter = `https://${a.code}.goatcounter.com/count`;
    s.src = "https://gc.zgo.at/count.js";
    document.head.appendChild(s);
  }

  /* ---------- init ---------- */
  setLang(localStorage.getItem("tg-lang") === "en" ? "en" : "es");
  refreshSoundBtn();
  initAnalytics();
})();