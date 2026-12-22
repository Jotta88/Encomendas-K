/**
 * Som triunfante idêntico ao de nova encomenda
 * Notas: Dó (C5), Mi (E5), Sol (G5), Dó Agudo (C6)
 */
export function playOrderChimeSound(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const playNote = (
      freq: number, 
      startTime: number, 
      duration: number, 
      oscType: OscillatorType = "sine", 
      volume = 0.35
    ) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(freq, startTime);
      osc.type = oscType;
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.01, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = audioCtx.currentTime;
    // Acorde alegre de 4 notas da encomenda:
    playNote(523.25, now, 0.3, "triangle", 0.35);         // C5
    playNote(659.25, now + 0.12, 0.3, "triangle", 0.35);  // E5
    playNote(783.99, now + 0.24, 0.5, "sine", 0.35);      // G5
    playNote(1046.50, now + 0.36, 0.6, "sine", 0.35);     // C6
  } catch (e) {
    console.warn("playOrderChimeSound warning:", e);
  }
}

/**
 * Som clássico e inconfundível de notificação do Windows Live Messenger (MSN)
 * Acorde ascendente cristalino (Mi5, Lá5, Ré6) com decaimento suave
 */
export function playMessengerDingSound(): void {
  try {
    const AudioContextClass = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioContextClass) return;

    const audioCtx = new AudioContextClass();
    if (audioCtx.state === "suspended") {
      audioCtx.resume().catch(() => {});
    }

    const playTone = (
      freq: number, 
      startTime: number, 
      duration: number, 
      volume = 0.35
    ) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.frequency.setValueAtTime(freq, startTime);
      osc.type = "sine";
      gain.gain.setValueAtTime(volume, startTime);
      gain.gain.exponentialRampToValueAtTime(0.001, startTime + duration);
      osc.start(startTime);
      osc.stop(startTime + duration);
    };

    const now = audioCtx.currentTime;
    playTone(659.25, now, 0.12, 0.30);         // E5
    playTone(880.00, now + 0.08, 0.14, 0.32);  // A5
    playTone(1174.66, now + 0.16, 0.45, 0.35); // D6
  } catch (e) {
    console.warn("playMessengerDingSound warning:", e);
  }
}

