import "./style.css";
import { Game } from "./core/Game";

function showFatalError(message: string): void {
  const overlay = document.createElement("div");
  overlay.className = "overlay fatal-error";
  const title = document.createElement("h2");
  title.textContent = "Failed to start";
  const text = document.createElement("p");
  text.textContent = message;
  overlay.append(title, text);
  document.getElementById("app")?.appendChild(overlay);
}

async function bootstrap(): Promise<void> {
  const container = document.getElementById("app");
  if (!container) {
    showFatalError("Missing #app container element.");
    return;
  }

  if (!("PointerLockEvent" in window) && !("pointerLockElement" in document)) {
    showFatalError("This browser does not support the Pointer Lock API.");
    return;
  }

  try {
    const game = new Game(container);
    await game.init();
  } catch (error) {
    // Fatal boot failure: log to the console so the cause is inspectable.
    // eslint-disable-next-line no-console
    console.error("WebDrive failed to initialize:", error);
    showFatalError(error instanceof Error ? error.message : "Unknown initialization error.");
  }
}

void bootstrap();
