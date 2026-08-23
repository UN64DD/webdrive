/**
 * Start screen and pause overlay. Owns its DOM; the Game wires up
 * `onStart` / `onResume` callbacks (pointer-lock requests stay in Game).
 */
export class Menu {
  onStart: (() => void) | null = null;
  onResume: (() => void) | null = null;

  private readonly startScreen: HTMLElement;
  private readonly startButton: HTMLButtonElement;
  private readonly pauseScreen: HTMLElement;

  constructor(container: HTMLElement) {
    this.startButton = document.createElement("button");
    this.startButton.className = "btn";
    this.startButton.disabled = true;
    this.startButton.textContent = "Loading Physics…";
    this.startButton.addEventListener("click", () => this.onStart?.());

    const resumeButton = document.createElement("button");
    resumeButton.className = "btn";
    resumeButton.textContent = "Resume";
    resumeButton.addEventListener("click", () => this.onResume?.());

    this.startScreen = this.buildStartScreen();
    this.pauseScreen = this.buildPauseScreen(resumeButton);
    container.append(this.startScreen, this.pauseScreen);
  }

  /** Start screen is shown until the engine finished booting. */
  setEngineReady(ready: boolean): void {
    this.startButton.disabled = !ready;
    this.startButton.textContent = ready ? "Start Simulation" : "Loading Physics…";
  }

  showStart(): void {
    this.startScreen.classList.remove("hidden");
  }

  hideStart(): void {
    this.startScreen.classList.add("hidden");
  }

  showPause(): void {
    this.pauseScreen.classList.remove("hidden");
  }

  hidePause(): void {
    this.pauseScreen.classList.add("hidden");
  }

  dispose(): void {
    this.startScreen.remove();
    this.pauseScreen.remove();
  }

  private buildStartScreen(): HTMLElement {
    const screen = document.createElement("div");
    screen.className = "overlay start-screen";

    const title = document.createElement("h1");
    title.className = "title";
    title.textContent = "WEBDRIVE";

    const tagline = document.createElement("p");
    tagline.className = "tagline";
    tagline.textContent = "Explore. Drive. Simulate.";

    const controls = this.buildControlsList();

    screen.append(title, tagline, this.startButton, controls);
    return screen;
  }

  private buildPauseScreen(resumeButton: HTMLButtonElement): HTMLElement {
    const screen = document.createElement("div");
    screen.className = "overlay pause-screen hidden";

    const title = document.createElement("h2");
    title.textContent = "PAUSED";

    screen.append(title, resumeButton, this.buildControlsList());
    return screen;
  }

  private buildControlsList(): HTMLElement {
    const rows: Array<[string, string]> = [
      ["Move", "W A S D"],
      ["Sprint", "Shift"],
      ["Jump", "Space"],
      ["Interact", "E"],
      ["Pause", "Esc"],
    ];
    const list = document.createElement("dl");
    list.className = "controls";
    for (const [label, keys] of rows) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.innerHTML = keys
        .split(" ")
        .map((k) => `<span class="kbd">${k}</span>`)
        .join("");
      list.append(dt, dd);
    }
    return list;
  }
}
