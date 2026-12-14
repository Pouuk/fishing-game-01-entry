// Keyboard and mouse, translated into game intents. The main loop polls
// `held` for continuous actions (charge cast, reel) and drains `pressed`
// for one-shot actions (hook, panels), so timing never depends on the
// browser's key-repeat rate.

export function createInput(canvas, toDesign) {
  const input = {
    held: false, // Space or mouse button currently down
    pressed: [], // queued one-shot intents: 'action', 'spot1'.., 'bait', ...
    pointer: { x: 0, y: 0 },
    clicks: [], // design-space click points for panel buttons
  };

  function queue(intent) {
    input.pressed.push(intent);
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') {
      event.preventDefault();
      if (!input.held) queue('action');
      input.held = true;
    } else if (key === '1') queue('spot0');
    else if (key === '2') queue('spot1');
    else if (key === '3') queue('spot2');
    else if (key === 'b') queue('bait');
    else if (key === 's') queue('shop');
    else if (key === 'l') queue('log');
    else if (key === 'p' || key === 'escape') queue('pause');
    else if (key === 'm') queue('mute');
  });

  window.addEventListener('keyup', (event) => {
    const key = event.key.toLowerCase();
    if (key === ' ' || key === 'enter') input.held = false;
  });

  canvas.addEventListener('pointerdown', (event) => {
    const point = toDesign(event);
    input.pointer = point;
    input.clicks.push(point);
    if (!input.held) queue('action');
    input.held = true;
  });
  window.addEventListener('pointerup', () => {
    input.held = false;
  });
  canvas.addEventListener('pointermove', (event) => {
    input.pointer = toDesign(event);
  });

  return input;
}
