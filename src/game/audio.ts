let ctx: AudioContext | null = null;
let muted = false;

export function setMuted(next: boolean) {
  muted = next;
}

export function unlockAudio() {
  if (typeof window === "undefined") return;
  const AC = window.AudioContext;
  if (!AC) return;
  if (!ctx) ctx = new AC();
  if (ctx.state === "suspended") void ctx.resume();
}

function tone(freq: number, dur: number, type: OscillatorType, gainValue: number, delay = 0) {
  if (!ctx || muted) return;
  const now = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  gain.gain.setValueAtTime(0.0001, now);
  gain.gain.exponentialRampToValueAtTime(gainValue, now + 0.02);
  gain.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + dur + 0.03);
}

export function playCorrect() {
  tone(523.25, 0.12, "sine", 0.07);
  tone(659.25, 0.14, "sine", 0.06, 0.09);
  tone(783.99, 0.2, "sine", 0.05, 0.18);
}

export function playWrong() {
  tone(196, 0.18, "triangle", 0.05);
  tone(146.83, 0.26, "triangle", 0.045, 0.1);
}

export function playFanfare() {
  [392, 523.25, 659.25, 783.99].forEach((freq, i) => tone(freq, 0.28, "sine", 0.06, i * 0.12));
}
