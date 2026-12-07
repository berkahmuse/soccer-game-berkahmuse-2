// Keyboard and mouse input: WASD/arrows move, mouse aims passes and shots.
export const keys = {};
export const mouse = { x: 900, y: 360, down: false, clicked: false, rightClicked: false };
let pressedQueue = [];

export function installInput(canvas, onFirstGesture) {
  window.addEventListener("keydown", (e) => {
    const k = e.key.toLowerCase();
    if (["arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(k)) e.preventDefault();
    if (!keys[k]) pressedQueue.push(k);
    keys[k] = true;
    onFirstGesture();
  });
  window.addEventListener("keyup", (e) => { keys[e.key.toLowerCase()] = false; });
  canvas.addEventListener("mousemove", (e) => {
    const r = canvas.getBoundingClientRect();
    mouse.x = (e.clientX - r.left) * (canvas.width / r.width);
    mouse.y = (e.clientY - r.top) * (canvas.height / r.height);
  });
  canvas.addEventListener("mousedown", (e) => {
    onFirstGesture();
    if (e.button === 0) { mouse.down = true; mouse.clicked = true; }
    if (e.button === 2) mouse.rightClicked = true;
  });
  window.addEventListener("mouseup", () => { mouse.down = false; });
  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
}

export function wasPressed(k) {
  const i = pressedQueue.indexOf(k);
  if (i < 0) return false;
  pressedQueue.splice(i, 1);
  return true;
}
export function consumeClicks() {
  const c = { left: mouse.clicked, right: mouse.rightClicked };
  mouse.clicked = false; mouse.rightClicked = false;
  return c;
}
export function moveVector() {
  let x = 0, y = 0;
  if (keys["a"] || keys["arrowleft"]) x -= 1;
  if (keys["d"] || keys["arrowright"]) x += 1;
  if (keys["w"] || keys["arrowup"]) y -= 1;
  if (keys["s"] || keys["arrowdown"]) y += 1;
  const len = Math.hypot(x, y) || 1;
  return { x: x / len, y: y / len, active: x !== 0 || y !== 0 };
}
export function sprintHeld() { return !!(keys["shift"]); }
export function shootHeld() { return !!(keys["x"]); }
