# TUXEVIL//GAMES

Landing central de los juegos de tuxevil: showcase de las capacidades del modelo **Qwen4** para desarrollo de videojuegos usando el agente **pi**.

Web estática pura (HTML/CSS/JS, sin frameworks), estética cyberpunk/consola retro, dark mode, idiomas ES/EN, sonidos UI sintetizados, campo de estrellas animado, categorías de juegos y atajos de teclado.

## Estructura

```
index.html            # página única
assets/css/style.css  # estilos cyberpunk
assets/js/games.js    # catálogo de juegos + categorías + config (analítica)  ← editar aquí
assets/js/i18n.js     # diccionario ES/EN
assets/js/audio.js    # sonidos WebAudio
assets/js/stars.js    # fondo de estrellas
assets/js/main.js     # render, i18n, atajos, analítica
static/               # juegos estáticos (HTML autocontenido, se sirven con la landing)
```

## Categorías y despliegue

| Categoría | Dónde vive | playUrl |
|-----------|------------|---------|
| `static` | `static/*.html` (commiteado aquí) | `./static/<juego>.html` |
| `local` (dev) | carpeta con su propio repo (`.gitignore`) + servicio systemd | `http://localhost:3000/` (puerto del juego) |

Los juegos con servidor se levantan localmente mientras están en dev y después se despliegan en el servidor prod: al desplegar, solo cambia el `playUrl` en `assets/js/games.js`.

## Servicios (systemd)

- `games-landing.service` — landing en `http://0.0.0.0:8080` (python3 http.server)
- `games-asteroids.service` — asteroids dev en `http://localhost:3000` (Node.js)

```bash
systemctl status games-landing games-asteroids
journalctl -u games-landing -f
```

## Añadir un juego nuevo

**Estático:** copia el HTML a `static/`, añade su entrada a `GAMES` en `assets/js/games.js`.

**Con servidor:** clona su repo en la raíz (y añádelo a `.gitignore`), crea su entrada con `category: "local"`, y crea su servicio systemd si hace falta.

El atajo `[N-1]` y la tarjeta se generan solos.

## Analítica

GoatCounter (gratis, privacy-friendly). Crea la cuenta y pon tu código en `SITE_CONFIG.analytics.code` en `assets/js/games.js`; si se deja vacío no se carga nada.

## Atajos

| Tecla | Acción |
|-------|--------|
| `1`–`9` | Jugar al juego N |
| `J` / `A` | Ir a juegos / proyecto |
| `L` | Cambiar idioma ES/EN |
| `M` | Sonido on/off |