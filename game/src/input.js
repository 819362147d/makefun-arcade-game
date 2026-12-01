// input.js — keyboard and mouse in one place. The paddle answers to the
// mouse (it chases the pointer) and to the arrow keys / A and D; Space or a
// click launches the ball and fires the laser; Enter starts or restarts;
// P pauses; M mutes. Edge-triggered actions (launch, fire, start) are
// consumed once per frame through poll().
export function createInput(canvas) {
  const keys = new Set();
  const state = {
    mouseX: null,
    mouseSeen: false,
    launchQueued: false,
    fireQueued: false,
    startQueued: false,
    pauseQueued: false,
    muteQueued: false,
  };

  function canvasX(clientX) {
    const rect = canvas.getBoundingClientRect();
    return ((clientX - rect.left) / rect.width) * 1280;
  }

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    keys.add(event.code);
    if (event.code === 'Space') {
      state.launchQueued = true;
      state.fireQueued = true;
      event.preventDefault();
    }
    if (event.code === 'Enter') state.startQueued = true;
    if (event.code === 'KeyP') state.pauseQueued = true;
    if (event.code === 'KeyM') state.muteQueued = true;
    if (event.code === 'ArrowLeft' || event.code === 'ArrowRight') event.preventDefault();
  });
  window.addEventListener('keyup', (event) => keys.delete(event.code));
  window.addEventListener('blur', () => keys.clear());

  canvas.addEventListener('pointermove', (event) => {
    state.mouseX = canvasX(event.clientX);
    state.mouseSeen = true;
  });
  canvas.addEventListener('pointerdown', (event) => {
    state.mouseX = canvasX(event.clientX);
    state.mouseSeen = true;
    state.launchQueued = true;
    state.fireQueued = true;
    state.startQueued = true;
  });

  return {
    /** Read this frame's input and clear the one-shot flags. */
    poll() {
      let move = 0;
      if (keys.has('ArrowLeft') || keys.has('KeyA')) move -= 1;
      if (keys.has('ArrowRight') || keys.has('KeyD')) move += 1;
      const frame = {
        move,
        mouseX: state.mouseX,
        mouseSeen: state.mouseSeen,
        launch: state.launchQueued,
        fire: state.fireQueued,
        start: state.startQueued,
        pause: state.pauseQueued,
        mute: state.muteQueued,
      };
      state.launchQueued = false;
      state.fireQueued = false;
      state.startQueued = false;
      state.pauseQueued = false;
      state.muteQueued = false;
      return frame;
    },
  };
}
