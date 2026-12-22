export function playPrizeSound(): AudioContext | null {
    if (!window.AudioContext) {
        return null;
    }

    const audio = new AudioContext();
    const start = audio.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 783.99, 1046.5];
    notes.forEach((frequency, index) => {
        const time = start + index * 0.125;
        const duration = index === notes.length - 1 ? 0.95 : 0.42;
        for (const harmonic of [1, 2, 3]) {
            const tone = audio.createOscillator();
            const gain = audio.createGain();
            tone.frequency.value = frequency * harmonic;
            gain.gain.setValueAtTime(0, time);
            gain.gain.linearRampToValueAtTime(
                0.12 / harmonic ** 2,
                time + 0.012,
            );
            gain.gain.exponentialRampToValueAtTime(0.0001, time + duration);
            tone.connect(gain).connect(audio.destination);
            tone.start(time);
            tone.stop(time + duration);
        }
    });
    return audio;
}
