// Keyboard and mouse, translated into game intents. main.js registers
// handlers; this module owns the listeners and the held-button state the
// reeling minigame polls every frame.

export function makeInput(canvas, toDesign) {
  const handlers = { press: [], release: [], key: [], click: [] };
  let holding = false;
  let pointer = { x: 0, y: 0 };

  function emit(kind, payload) {
    for (const fn of handlers[kind]) fn(payload);
  }

  function isActionKey(code) {
    return code === 'Space' || code === 'Enter';
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    if (isActionKey(event.code)) {
      event.preventDefault();
      holding = true;
      emit('press', { via: 'key' });
    } else {
      emit('key', { code: event.code });
    }
  });

  window.addEventListener('keyup', (event) => {
    if (isActionKey(event.code)) {
      holding = false;
      emit('release', { via: 'key' });
    }
  });

  canvas.addEventListener('pointerdown', (event) => {
    const pos = toDesign(event.clientX, event.clientY);
    pointer = pos;
    holding = true;
    emit('click', pos);
    emit('press', { via: 'pointer', ...pos });
  });

  window.addEventListener('pointerup', () => {
    if (!holding) return;
    holding = false;
    emit('release', { via: 'pointer' });
  });

  canvas.addEventListener('pointermove', (event) => {
    pointer = toDesign(event.clientX, event.clientY);
  });

  return {
    on(kind, fn) { handlers[kind].push(fn); },
    get holding() { return holding; },
    get pointer() { return pointer; },
    // Shot mode and tests drive input without real events.
    setHolding(value) { holding = value; },
  };
}
