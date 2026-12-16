// Alle Modelle der Baureihe haben dieselbe Registerbelegung und unterscheiden sich in der Anzahl der Kanäle. Die
// analogen Ausgänge liefern 0-10V.
function mxxtModel(name, analogOutputCount, digitalOutputCount) {
  const hints = [];
  if (analogOutputCount > 0) {
    hints.push("Für die Analogausgänge muss das Gerät mit 24-36VDC versorgt werden.");
  }
  if (digitalOutputCount >= 2) {
    hints.push(
      "DO1 und DO2 stehen nur als normale Digitalausgänge zur Verfügung, solange die Impulsausgabe (DO1 Pulse Output, DO2 Direction Control) in der Konfigurationssoftware des Geräts nicht aktiviert ist.",
    );
  }
  return {
    value: name,
    text: name,
    analogOutputs: Array.from({ length: analogOutputCount }, (_, index) => ({
      name: `AO${index + 1}`,
      signal: "voltage",
    })),
    digitalOutputs: Array.from({ length: digitalOutputCount }, (_, index) => `DO${index + 1}`),
    hints: hints,
  };
}

export const MODELS = [mxxtModel("M120T", 2, 4)];
