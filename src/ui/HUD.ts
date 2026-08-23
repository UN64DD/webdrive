/**
 * Minimal HUD: crosshair, interaction prompt and a state hint.
 * DOM is created once; per-frame updates only touch text/classes
 * when the value actually changes.
 */
export class HUD {
  private readonly root: HTMLElement;
  private readonly promptElement: HTMLElement;
  private readonly hintElement: HTMLElement;
  private lastPrompt: string | null = null;
  private lastActive = false;

  constructor(container: HTMLElement) {
    this.root = document.createElement("div");
    this.root.className = "hud";

    const crosshair = document.createElement("div");
    crosshair.className = "crosshair";
    const dot = document.createElement("div");
    dot.className = "crosshair-dot";
    crosshair.appendChild(dot);

    this.promptElement = document.createElement("div");
    this.promptElement.className = "prompt";

    this.hintElement = document.createElement("div");
    this.hintElement.className = "hud-hint";
    this.hintElement.textContent = "Esc — pause";

    this.root.append(crosshair, this.promptElement, this.hintElement);
    container.appendChild(this.root);
  }

  setPrompt(text: string | null, active: boolean): void {
    if (text !== this.lastPrompt) {
      if (text === null) {
        this.promptElement.textContent = "";
        this.promptElement.classList.remove("visible");
      } else {
        const key = document.createElement("span");
        key.className = "kbd";
        key.textContent = "E";
        this.promptElement.replaceChildren(key, document.createTextNode(text));
        this.promptElement.classList.add("visible");
      }
      this.lastPrompt = text;
    }
    if (active !== this.lastActive) {
      this.root.classList.toggle("interact-active", active);
      this.lastActive = active;
    }
  }

  setVisible(visible: boolean): void {
    this.root.classList.toggle("hidden", !visible);
  }

  dispose(): void {
    this.root.remove();
  }
}
