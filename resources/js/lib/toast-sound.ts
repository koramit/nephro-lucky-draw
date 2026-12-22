let audio: AudioContext | undefined;

export function prepareToastSound(): void {
    if (!window.AudioContext) return;
    try {
        audio ??= new AudioContext();
        if (audio.state !== 'running') void audio.resume().catch(() => {});
    } catch {
        // Audio is optional on devices without an available output.
    }
}

export function playToastSound(): void {
    if (audio?.state !== 'running') return;

    const tone = audio.createOscillator();
    const gain = audio.createGain();
    const start = audio.currentTime;
    tone.frequency.setValueAtTime(660, start);
    tone.frequency.setValueAtTime(880, start + 0.09);
    gain.gain.setValueAtTime(0, start);
    gain.gain.linearRampToValueAtTime(0.09, start + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.28);
    tone.connect(gain).connect(audio.destination);
    tone.onended = () => {
        tone.disconnect();
        gain.disconnect();
    };
    tone.start(start);
    tone.stop(start + 0.28);
}
