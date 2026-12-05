<template>
  <status-card
    v-if="electricityPricingConfigured"
    subtype="secondary"
    :state="combinedState"
    :state-message="combinedStateMessage"
  >
    <template #header-left>
      <font-awesome-icon :icon="['fas', 'ranking-star']" />
      Strompreise
    </template>
    <template #header-right>{{ currentPrice }}&nbsp;ct/kWh</template>
    <openwb-base-card
      subtype="white"
      body-bg="white"
      class="py-1 mb-2"
    >
      <template #header>Tarifinformationen</template>
      <div
        v-for="channel in providerChannels"
        :key="channel.key"
        class="row"
      >
        <div class="col-xl-4 pr-0">{{ channel.label }}:</div>
        <div class="col ml-3">
          {{ channel.providerName }}
        </div>
      </div>
    </openwb-base-card>
    <openwb-base-card
      subtype="white"
      body-bg="white"
      class="py-1 mb-2"
    >
      <openwb-time-series-chart
        :datasets="chartDatasets"
        y-axis-label="Preis [ct/kWh]"
        :y-axis-begin-at-zero="true"
        :zoomable="true"
        :show-legend="showLegend"
        :y-axis-step-size="0.01"
      />
    </openwb-base-card>
  </status-card>
</template>

<script>
import ComponentState from "../mixins/ComponentState.vue";
import {
  TOPIC_PREFIX,
  CHANNEL_TOPICS,
  activePriceChannels,
  priceChartDatasets,
  priceEntries,
} from "../electricity_pricing/priceChannels.js";
import EnergyHardware, { HARDWARE_TOPICS } from "../mixins/EnergyHardware.vue";
import StatusCard from "./StatusCard.vue";
import OpenwbTimeSeriesChart from "../OpenwbTimeSeriesChart.vue";

import { library } from "@fortawesome/fontawesome-svg-core";
import { faRankingStar as fasRankingStar } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

library.add(fasRankingStar);

export default {
  name: "ElectricityPricingCard",
  components: {
    StatusCard,
    FontAwesomeIcon,
    OpenwbTimeSeriesChart,
  },
  mixins: [ComponentState, EnergyHardware],
  data() {
    return {
      mqttTopics: [
        ...HARDWARE_TOPICS.map((entry) => entry.topic),
        `${TOPIC_PREFIX}/controllable`,
        `${TOPIC_PREFIX}/get/prices`,
        ...CHANNEL_TOPICS,
      ].map((topic) => ({
        topic,
        writeable: false,
      })),
    };
  },
  computed: {
    // wie die Preis-Seite: nur bei Preisen, die sich ändern (kein reiner fester Preis)
    electricityPricingConfigured() {
      return this.epValue("controllable");
    },
    totalPriceEntries() {
      return priceEntries(this.epValue("get/prices"));
    },
    channels() {
      return activePriceChannels(this.epValue, this.availableHardware);
    },
    // Tariff information and status only for the channels that fetch prices; the others are fixed prices
    providerChannels() {
      return this.channels.filter((channel) => !channel.requires);
    },
    chartDatasets() {
      return priceChartDatasets(this.epValue, this.channels);
    },
    currentPrice() {
      if (this.totalPriceEntries.length === 0) {
        return this.formatNumber(0, 2);
      }
      return this.formatNumber(this.totalPriceEntries[0].value || 0, 2);
    },
    baseTopic: {
      get() {
        return "openWB/optional/ep/flexible_tariff";
      },
    },
    combinedState() {
      return Math.max(0, ...this.providerChannels.map((channel) => channel.faultState));
    },
    combinedStateMessage() {
      const messages = this.providerChannels.map(
        (channel) => `${channel.label}: ${channel.faultState > 0 ? channel.faultMessage : "Kein Fehler."}`,
      );
      return messages.length > 0 ? messages.join("\n") : undefined;
    },
    showLegend() {
      return this.channels.length > 1;
    },
  },
  methods: {
    epValue(path) {
      return this.$store.state.mqtt[`${TOPIC_PREFIX}/${path}`];
    },
  },
};
</script>
