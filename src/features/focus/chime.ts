let context: AudioContext | null = null;

/** À appeler pendant un clic : les navigateurs refusent le son sans geste préalable. */
export function unlockChime(): void {
  context ??= new AudioContext();
  void context.resume();
}

/** Deux notes douces qui s'éteignent lentement. Muet si le son n'a pas été autorisé. */
export function playChime(): void {
  if (context?.state !== "running") return;
  const start = context.currentTime;
  for (const [delay, frequency] of [[0, 523.25], [0.28, 783.99]] as const) {
    const tone = context.createOscillator();
    const volume = context.createGain();
    tone.frequency.value = frequency;
    volume.gain.setValueAtTime(0, start + delay);
    volume.gain.linearRampToValueAtTime(0.14, start + delay + 0.04);
    volume.gain.exponentialRampToValueAtTime(0.0001, start + delay + 2.6);
    tone.connect(volume).connect(context.destination);
    tone.start(start + delay);
    tone.stop(start + delay + 2.7);
  }
}
