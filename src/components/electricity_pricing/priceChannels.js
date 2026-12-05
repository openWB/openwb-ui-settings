export const TOPIC_PREFIX = "openWB/optional/ep";

// Price channels besides the combined price. Sources of the energy mix are off in the chart until
// switched on in the legend, because they would only clutter the grid price most users care about.
export const PRICE_CHANNELS = [
  { key: "flexible_tariff", label: "Stromtarif", color: "rgba(139, 0, 0, 0.9)" },
  { key: "grid_fee", label: "Netzentgelt", color: "rgba(255, 0, 0, 0.4)" },
  {
    key: "pv_price",
    label: "Preis für Erzeugung",
    color: "rgba(255, 140, 0, 0.9)",
    hiddenByDefault: true,
    requires: "inverter",
  },
  {
    key: "bat_price",
    label: "Preis für Speicherentladung",
    color: "rgba(0, 90, 200, 0.9)",
    hiddenByDefault: true,
    requires: "battery",
  },
  {
    key: "feed_in_price",
    label: "Einspeisevergütung",
    color: "rgba(120, 60, 180, 0.9)",
    hiddenByDefault: true,
    requires: "inverter",
  },
  {
    key: "cp_price",
    label: "Rückspeisung aus Ladepunkten",
    color: "rgba(0, 150, 110, 0.9)",
    hiddenByDefault: true,
    requires: "bidi",
  },
];

export const CHANNEL_TOPICS = PRICE_CHANNELS.flatMap(({ key }) =>
  ["get/fault_state", "get/fault_str", "get/prices", "provider"].map((suffix) => `${TOPIC_PREFIX}/${key}/${suffix}`),
);

// timestamp seconds -> milliseconds, price €/Wh -> ct/kWh
export function priceEntries(prices) {
  if (!prices || typeof prices !== "object") {
    return [];
  }
  return Object.entries(prices)
    .map(([timestamp, value]) => ({ timestamp: Number(timestamp) * 1000, value: Number(value) * 100000 }))
    .filter((entry) => Number.isFinite(entry.timestamp) && Number.isFinite(entry.value))
    .sort((a, b) => a.timestamp - b.timestamp);
}

// The single prices must not reach further than the combined price.
function cutoffOf(totalEntries) {
  if (totalEntries.length === 0) {
    return null;
  }
  const last = totalEntries[totalEntries.length - 1];
  if (totalEntries.length === 1) {
    return new Date().setHours(23, 59, 59, 999).valueOf();
  }
  const previous = totalEntries[totalEntries.length - 2];
  return last.timestamp + (last.timestamp - previous.timestamp) - 1;
}

/**
 * Channels with a configured provider and the matching hardware.
 * @param {(path: string) => any} epValue reads a topic below openWB/optional/ep
 * @param {{inverter: boolean, battery: boolean, bidi: boolean}} hardware
 */
export function activePriceChannels(epValue, hardware) {
  const cutoff = cutoffOf(priceEntries(epValue("get/prices")));
  return PRICE_CHANNELS.flatMap((channel) => {
    const provider = epValue(`${channel.key}/provider`);
    if (!provider?.type || (channel.requires && !hardware[channel.requires])) {
      return [];
    }
    return {
      ...channel,
      providerName: provider.name,
      entries: priceEntries(epValue(`${channel.key}/get/prices`)).filter(
        (entry) => cutoff === null || entry.timestamp <= cutoff,
      ),
      faultState: epValue(`${channel.key}/get/fault_state`) || 0,
      faultMessage: epValue(`${channel.key}/get/fault_str`),
    };
  });
}

/**
 * Datasets of all active channels, shared by the status card and the settings page.
 * The combined price only differs from the tariff once grid fees are added, so it is only drawn then.
 */
export function priceChartDatasets(epValue, channels) {
  const keys = channels.map((channel) => channel.key);
  const combined =
    keys.includes("flexible_tariff") && keys.includes("grid_fee")
      ? [
          {
            label: "Gesamtpreis",
            unit: "ct/kWh",
            color: "rgba(0, 149, 0, 0.9)",
            backgroundColor: "rgba(0, 149, 0, 0.7)",
            stepped: true,
            data: priceEntries(epValue("get/prices")),
          },
        ]
      : [];
  return [
    ...combined,
    ...channels.map((channel) => ({
      label: channel.label,
      unit: "ct/kWh",
      color: channel.color,
      backgroundColor: channel.color,
      stepped: true,
      hiddenByDefault: channel.hiddenByDefault,
      data: channel.entries,
    })),
  ];
}
