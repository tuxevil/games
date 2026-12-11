// ============================================================
// CHROME UPRISING — gestión de teclado
// Estados "held" + flancos "pressed" (edge) por frame.
// ============================================================

const GAME_KEYS = new Set([
  "KeyA", "KeyD", "ArrowLeft", "ArrowRight",
  "KeyW", "ArrowUp", "KeyS", "ArrowDown",
  "Space", "KeyK", "KeyJ", "KeyZ",
  "ShiftLeft", "ShiftRight", "KeyL",
  "Digit1", "Digit2", "Digit3", "Numpad1", "Numpad2", "Numpad3",
  "KeyM", "KeyP", "KeyR", "Enter",
]);

export class Input {
  constructor() {
    this.held = new Set();
    this.pressedSet = new Set();

    window.addEventListener("keydown", (e) => {
      if (!GAME_KEYS.has(e.code)) return;
      e.preventDefault(); // evita scroll con flechas/espacio
      if (!e.repeat) this.pressedSet.add(e.code);
      this.held.add(e.code);
    });

    window.addEventListener("keyup", (e) => {
      if (GAME_KEYS.has(e.code)) e.preventDefault();
      this.held.delete(e.code);
    });

    window.addEventListener("blur", () => {
      this.held.clear();
      this.pressedSet.clear();
    });
  }

  // Devuelve snapshot del frame y consume los flancos.
  poll() {
    const h = (code) => this.held.has(code);
    const any = (...codes) => codes.some(h);
    const pressed = (...codes) => codes.some((c) => this.pressedSet.has(c));

    const snap = {
      left: any("KeyA", "ArrowLeft"),
      right: any("KeyD", "ArrowRight"),
      up: any("KeyW", "ArrowUp"),
      down: any("KeyS", "ArrowDown"),
      jump: any("Space", "KeyK"),
      jumpPressed: pressed("Space", "KeyK"),
      fire: any("KeyJ", "KeyZ"),
      dash: any("ShiftLeft", "ShiftRight", "KeyL"),
      dashPressed: pressed("ShiftLeft", "ShiftRight", "KeyL"),
      one: pressed("Digit1", "Numpad1"),
      two: pressed("Digit2", "Numpad2"),
      three: pressed("Digit3", "Numpad3"),
      confirm: pressed("Enter"),
      pausePressed: pressed("KeyP"),
      mutePressed: pressed("KeyM"),
      restartPressed: pressed("KeyR"),
      anyPressed: this.pressedSet.size > 0,
    };

    this.pressedSet.clear();
    return snap;
  }
}