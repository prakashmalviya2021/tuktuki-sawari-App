// Free ride alert: loud beeping via Web Audio + vibration for up to 30 seconds.
let ctx: AudioContext | null = null;
let stopAt = 0;
let timer: ReturnType<typeof setInterval> | null = null;

export function unlockAlertSound() {
  try {
    ctx ??= new AudioContext();
    if (ctx.state === 'suspended') void ctx.resume();
  } catch {
    // Audio is unavailable in this browser.
  }
}

function beep() {
  if (!ctx) return;
  const oscillator = ctx.createOscillator();
  const gain = ctx.createGain();
  oscillator.type = 'square';
  oscillator.frequency.value = 880;
  gain.gain.setValueAtTime(0.4, ctx.currentTime);
  gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
  oscillator.connect(gain).connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.4);
}

export function startRideAlert(seconds = 30) {
  unlockAlertSound();
  stopAt = Date.now() + seconds * 1000;
  if (timer) return;
  timer = setInterval(() => {
    if (Date.now() > stopAt) {
      stopRideAlert();
      return;
    }
    beep();
    try {
      navigator.vibrate?.([300, 150, 300]);
    } catch {
      // Vibration is unavailable in this browser.
    }
  }, 900);
}

export function stopRideAlert() {
  if (timer) clearInterval(timer);
  timer = null;
  try {
    navigator.vibrate?.(0);
  } catch {
    // Vibration is unavailable in this browser.
  }
}