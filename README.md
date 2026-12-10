# TUXEVIL//GAMES

Landing central de los juegos de tuxevil: showcase de las capacidades del modelo **Qwen4** para desarrollo de videojuegos usando el agente **pi**.

Web estática pura (HTML/CSS/JS, sin frameworks), estética cyberpunk/consola retro, dark mode, idiomas ES/EN, sonidos UI sintetizados, campo de estrellas animado y atajos de teclado.

## Estructura

```
index.html            # página única
assets/css/style.css  # estilos cyberpunk
assets/js/games.js    # catálogo de juegos + config (analítica)  ← editar aquí
assets/js/i18n.js     # diccionario ES/EN
assets/js/audio.js    # sonidos WebAudio
assets/js/stars.js    # fondo de estrellas
assets/js/main.js     # render, i18n, atajos, analítica
```

Cada juego vive en su **propio repositorio** y su carpeta está en `.gitignore` (p. ej. `asteroids/`).

## Desarrollo local

```bash
python3 -m http.server 8080
# → http://localhost:8080
```

Nota: `asteroids` es un juego con servidor Node.js, no estático. Para probarlo, arranca su propio servidor (`cd asteroids && npm start` → http://localhost:3000) y ajusta `playUrl` en `assets/js/games.js` según dónde se sirva.

## Añadir un juego nuevo

1. Clona/crea el repo del juego en su propia carpeta (se ignora automáticamente si lo añades a `.gitignore`).
2. Añade una entrada a `GAMES` en `assets/js/games.js` (nombre, tagline/desc ES+EN, tags, `playUrl`, `repoUrl`, `status`).
3. El atajo `[N-1]` y la tarjeta se generan solos.

## Analítica

GoatCounter (gratis, privacy-friendly). Crea la cuenta y pon tu código en `SITE_CONFIG.analytics.code` en `assets/js/games.js`; si se deja vacío no se carga nada.

## Atajos

| Tecla | Acción |
|-------|--------|
| `1`–`9` | Jugar al juego N |
| `J` / `A` | Ir a juegos / proyecto |
| `L` | Cambiar idioma ES/EN |
| `M` | Sonido on/off |