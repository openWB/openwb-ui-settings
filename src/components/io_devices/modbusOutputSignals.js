// Signaltypen der analogen Ausgänge: Einheit, oberes Ende des Signalbereichs und Live Zero (unteres Ende im Standardbereich)
export const SIGNALS = {
  voltage: { unit: "V", max: 10, liveZero: 1 },
  current: { unit: "mA", max: 20, liveZero: 4 },
};
