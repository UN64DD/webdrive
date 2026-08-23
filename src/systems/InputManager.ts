export type PointerLockChangeHandler = (locked: boolean) => void;
export type KeyPressHandler = () => void;

/** Keys whose default browser behaviour would interfere with gameplay. */
function isGameKey(code: string): boolean {
  return (
    code === "Space" ||
    code.startsWith("Arrow") ||
    code === "Tab" ||
    code.startsWith("Shift") ||
    code.startsWith("Key")
  );
}

/**
 * Central input tracking: keyboard state, mouse movement/buttons and
 * pointer-lock state. All DOM event listeners live here — no other
 * class should attach its own input listeners.
 */
export class InputManager {
  private target: HTMLElement | null = null;
  private pressedKeys = new Set<string>();
  private pressedButtons = new Set<number>();
  private mouseDX = 0;
  private mouseDY = 0;
  private lockHandlers = new Set<PointerLockChangeHandler>();
  private keyPressHandlers = new Map<string, Set<KeyPressHandler>>();

  /** True while the pointer is locked to the game canvas. */
  locked = false;

  attach(target: HTMLElement): void {
    this.detach();
    this.target = target;

    window.addEventListener("keydown", this.handleKeyDown);
    window.addEventListener("keyup", this.handleKeyUp);
    window.addEventListener("mousemove", this.handleMouseMove);
    window.addEventListener("mousedown", this.handleMouseDown);
    window.addEventListener("mouseup", this.handleMouseUp);
    document.addEventListener("pointerlockchange", this.handlePointerLockEvent);
    target.addEventListener("contextmenu", this.handleContextMenu);
    this.syncLockState();
  }

  detach(): void {
    window.removeEventListener("keydown", this.handleKeyDown);
    window.removeEventListener("keyup", this.handleKeyUp);
    window.removeEventListener("mousemove", this.handleMouseMove);
    window.removeEventListener("mousedown", this.handleMouseDown);
    window.removeEventListener("mouseup", this.handleMouseUp);
    document.removeEventListener("pointerlockchange", this.handlePointerLockEvent);
    this.target?.removeEventListener("contextmenu", this.handleContextMenu);
    this.target = null;
    this.reset();
  }

  onPointerLockChange(handler: PointerLockChangeHandler): void {
    this.lockHandlers.add(handler);
    if (this.locked) handler(true);
  }

  /** Fires once per physical key press (ignores OS key-repeat). */
  onKeyPress(code: string, handler: KeyPressHandler): void {
    let set = this.keyPressHandlers.get(code);
    if (!set) {
      set = new Set();
      this.keyPressHandlers.set(code, set);
    }
    set.add(handler);
  }

  isKeyDown(code: string): boolean {
    return this.pressedKeys.has(code);
  }

  isMouseButtonDown(button: number): boolean {
    return this.pressedButtons.has(button);
  }

  /**
   * Returns accumulated mouse movement in pixels since the last call
   * and resets the accumulators.
   */
  consumeMouseDelta(): { dx: number; dy: number } {
    const delta = { dx: this.mouseDX, dy: this.mouseDY };
    this.mouseDX = 0;
    this.mouseDY = 0;
    return delta;
  }

  private reset(): void {
    this.pressedKeys.clear();
    this.pressedButtons.clear();
    this.mouseDX = 0;
    this.mouseDY = 0;
  }

  private syncLockState(): void {
    const element = document.pointerLockElement;
    const locked = element !== null && element === this.target;
    if (locked !== this.locked) {
      this.locked = locked;
      if (!locked) this.reset();
      for (const handler of this.lockHandlers) handler(locked);
    }
  }

  private handleKeyDown = (event: KeyboardEvent): void => {
    if (isGameKey(event.code)) event.preventDefault();
    if (!event.repeat) {
      this.pressedKeys.add(event.code);
      this.keyPressHandlers.get(event.code)?.forEach((handler) => handler());
    }
  };

  private handleKeyUp = (event: KeyboardEvent): void => {
    this.pressedKeys.delete(event.code);
  };

  private handleMouseMove = (event: MouseEvent): void => {
    if (!this.locked) return;
    this.mouseDX += event.movementX;
    this.mouseDY += event.movementY;
  };

  private handleMouseDown = (event: MouseEvent): void => {
    this.pressedButtons.add(event.button);
  };

  private handleMouseUp = (event: MouseEvent): void => {
    this.pressedButtons.delete(event.button);
  };

  private handlePointerLockEvent = (): void => {
    this.syncLockState();
  };

  private handleContextMenu = (event: Event): void => {
    event.preventDefault();
  };
}
