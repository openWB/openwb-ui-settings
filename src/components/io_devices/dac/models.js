// Signaltypen der analogen Ausgänge: Einheit, oberes Ende des Signalbereichs und Live Zero (unteres Ende im Standardbereich)
export const SIGNALS = {
  voltage: { unit: "V", max: 10, liveZero: 1 },
  current: { unit: "mA", max: 20, liveZero: 4 },
};

// Signaltyp und Ausgänge der unterstützten Modelle. Jeder analoge Ausgang hat seinen eigenen Signaltyp.
export const MODELS = [
  { value: "N4Dac02", text: "N4Dac02", analogOutputs: [{ name: "AO1", signal: "voltage" }] },
  { value: "DA02", text: "DA02", analogOutputs: [{ name: "AO1", signal: "voltage" }] },
  {
    value: "M120T",
    text: "M120T",
    analogOutputs: [
      { name: "AO1", signal: "voltage" },
      { name: "AO2", signal: "voltage" },
    ],
    digitalOutputs: ["DO1", "DO2", "DO3", "DO4"],
    hints: [
      "Für die Analogausgänge muss das Gerät mit 24-36VDC versorgt werden.",
      "DO1 und DO2 stehen nur als normale Digitalausgänge zur Verfügung, solange die Impulsausgabe (DO1 Pulse Output, DO2 Direction Control) in der Konfigurationssoftware des Geräts nicht aktiviert ist.",
    ],
  },
  { value: "AA02B", text: "AA02B", analogOutputs: [{ name: "AO1", signal: "current" }] },
];
