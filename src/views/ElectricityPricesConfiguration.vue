<template>
  <div class="electricityPricesConfig">
    <form name="electricityPricesConfigForm">
      <openwb-base-card title="Abrechnung der Ladekosten">
        <div>
          <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
            <openwb-base-alert subtype="info">
              Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
              befindet.
            </openwb-base-alert>
          </div>
          <div v-else>
            <openwb-base-button-group-input
              title="Berechnung der Ladekosten nach"
              :buttons="[
                { buttonValue: 'mix', text: 'Strommix' },
                { buttonValue: 'grid', text: 'Strompreis' },
                { buttonValue: 'fixed', text: 'Eigenem Preis' },
              ]"
              :model-value="$store.state.mqtt['openWB/general/prices/cost_mode']"
              @update:model-value="updateState('openWB/general/prices/cost_mode', $event)"
            >
              <template #help>
                <ul class="mb-0">
                  <li>
                    <strong>Strommix:</strong> Im Lade-Protokoll werden die Anteile der Stromquellen (Netz, PV,
                    Speicher) berechnet und mit den jeweiligen Preisen multipliziert.
                  </li>
                  <li><strong>Strompreis:</strong> Die gesamte Energie wird zum Preis des Stromtarifs berechnet.</li>
                  <li>
                    <strong>Eigenem Preis:</strong> Die gesamte Energie wird zu einem festen Preis berechnet, z. B. wenn
                    die Abrechnung mit dem Arbeitgeber vereinbart ist. Die übrigen Preise und Statistiken bleiben
                    unverändert.
                  </li>
                </ul>
              </template>
            </openwb-base-button-group-input>
            <openwb-base-number-input
              v-if="$store.state.mqtt['openWB/general/prices/cost_mode'] === 'fixed'"
              title="Eigener Preis"
              :step="0.001"
              :precision="3"
              unit="ct/kWh"
              :min="0"
              required
              :model-value="$store.state.mqtt['openWB/general/prices/fixed_price'] * 100000"
              @update:model-value="
                updateState('openWB/general/prices/fixed_price', parseFloat(($event / 100000).toFixed(8)))
              "
            />
            <openwb-base-alert
              v-if="$store.state.mqtt['openWB/general/prices/cost_mode'] === 'fixed'"
              subtype="info"
            >
              Der Eigene Preis gilt nur für die Berechnung der Ladekosten. Stromtarif und Netzentgelte werden weiterhin
              für preisbasiertes Laden verwendet.
            </openwb-base-alert>
          </div>
        </div>
      </openwb-base-card>

      <openwb-base-card title="Stromtarif">
        <div>
          <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
            <openwb-base-alert subtype="info">
              Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
              befindet.
            </openwb-base-alert>
          </div>
          <div v-else>
            <openwb-base-alert
              v-if="!flexibleTariffProvider?.type"
              subtype="warning"
            >
              Es ist kein Stromtarif eingerichtet. Die Ladekosten werden mit {{ fallbackPriceText }} berechnet. Wähle
              die Art des Stromtarifs, z. B. "Fester Preis" für einen gleichbleibenden Preis.
            </openwb-base-alert>
            <openwb-base-alert subtype="info">
              <p>
                Der Stromtarif ist der Preis für Strom aus dem Netz. Er wird für die Berechnung der Ladekosten und für
                das preisbasierte Laden verwendet. Es gibt drei Arten:
              </p>
              <ul>
                <li><strong>Fester Preis:</strong> ein gleichbleibender Preis, nur für die Ladekosten.</li>
                <li>
                  <strong>Zeitabhängiger Tarif (HT/NT):</strong> Preise für bestimmte Zeiten, z. B. Hoch- und
                  Niedertarif oder §14a EnWG Modul 3.
                </li>
                <li><strong>Dynamischer Tarif:</strong> Börsenpreise eines Anbieters.</li>
              </ul>
              <p>Preisbasiertes Laden ist mit zeitabhängigen und dynamischen Tarifen möglich:</p>
              <ul class="mb-0">
                <li>
                  <strong>Eco und Zeitladen:</strong> Ist "Preisbasiertes Laden" gewählt, wird nur geladen, wenn der
                  Strompreis unter dem angegebenen maximalen Strompreis liegt.
                </li>
                <li>
                  <strong>Zielladen:</strong> Die Ladedauer wird ermittelt und dann zu den günstigsten Zeiten geladen.
                </li>
                <li>
                  <strong>Keine Preise abrufbar oder "Preisbasiertes Laden" abgewählt:</strong> Im Modus Eco wird immer
                  geladen, bei Zielladen zunächst mit PV-Überschuss und zum Erreichen des Zieltermins mit Netzstrom.
                </li>
              </ul>
            </openwb-base-alert>
            <openwb-base-select-input
              class="mb-2"
              title="Art des Stromtarifs"
              :options="priceTypeOptions"
              :model-value="selectedPriceType"
              @update:model-value="updateSelectedPriceType($event)"
            />
            <openwb-base-select-input
              v-if="providersOfSelectedPriceType.length > 1"
              class="mb-2"
              title="Anbieter"
              :options="providerOptionsOfSelectedPriceType"
              :model-value="flexibleTariffProvider ? flexibleTariffProvider.type : ''"
              @update:model-value="updateSelectedFlexibleTariff($event)"
            />
            <div v-if="flexibleTariffProvider?.type">
              <openwb-flexible-tariff-proxy
                :flexible-tariff="flexibleTariffProvider"
                @update:configuration="updateConfiguration('openWB/optional/ep/flexible_tariff/provider', $event)"
              />
            </div>
          </div>
        </div>
      </openwb-base-card>

      <openwb-base-card
        v-if="flexibleTariffProvider?.type && selectedPriceType === 'dynamic'"
        title="Allgemeine Informationen Stromtarif"
      >
        <div>
          <openwb-pricing-status source="flexible_tariff" />
        </div>
        <template #footer>
          <openwb-base-alert
            v-if="selectedPriceType === 'dynamic'"
            subtype="warning"
          >
            Je nach Anbieter kann die Anzahl der API-Abrufe begrenzt sein. Ein manuelles Aktualisieren kann daher
            fehlschlagen, wenn das Limit bereits erreicht wurde.
          </openwb-base-alert>
          <div class="row justify-content-center w-100">
            <div class="col-md-4 d-flex py-1 justify-content-center">
              <openwb-base-click-button
                class="btn-primary"
                @click="triggerUpdate('flexible_tariff')"
              >
                Strompreise aktualisieren
              </openwb-base-click-button>
            </div>
          </div>
        </template>
      </openwb-base-card>

      <openwb-base-card title="Netzentgelte">
        <div>
          <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
            <openwb-base-alert subtype="info">
              Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
              befindet.
            </openwb-base-alert>
          </div>
          <div v-else>
            <openwb-base-alert subtype="info">
              <p>
                Wenn sowohl ein Stromtarif als auch Netzentgelte konfiguriert sind, werden beide zum Gesamt-Strompreis
                verrechnet:
              </p>
              <ul>
                <li>Der Standardpreis der Netzentgelte ist im Stromtarif enthalten.</li>
                <li>
                  Die Differenz zwischen dem Standardpreis der Netzentgelte und den aktuellen Netzentgelten wird zum
                  Strompreis addiert.
                </li>
              </ul>
              <p class="mb-0">
                Beispiel: Standardpreis der Netzentgelte 10 ct/kWh, aktueller Preis 5 ct/kWh, Strompreis 20 ct/kWh. Der
                Gesamt-Strompreis ist 20 + (5 - 10) = 15 ct/kWh.
              </p>
            </openwb-base-alert>
            <openwb-base-select-input
              class="mb-2"
              title="Anbieter"
              :options="gridFeeList"
              :model-value="gridFeeProvider ? gridFeeProvider.type : ''"
              @update:model-value="updateSelectedGridFee($event)"
            />
            <div v-if="gridFeeProvider?.type">
              <openwb-grid-fee-proxy
                :grid-fee="gridFeeProvider"
                @update:configuration="updateConfiguration('openWB/optional/ep/grid_fee/provider', $event)"
              />
            </div>
          </div>
        </div>
      </openwb-base-card>

      <openwb-base-card
        v-if="gridFeeProvider?.type && gridFeeProvider.type !== 'fixed_hours'"
        title="Allgemeine Informationen Netzentgelte"
      >
        <div>
          <openwb-pricing-status source="grid_fee" />
        </div>
        <template #footer>
          <div class="row justify-content-center w-100">
            <div class="col-md-4 d-flex py-1 justify-content-center">
              <openwb-base-click-button
                class="btn-primary"
                @click="triggerUpdate('grid_fee')"
              >
                Netzentgelte aktualisieren
              </openwb-base-click-button>
            </div>
          </div>
        </template>
      </openwb-base-card>

      <openwb-base-card
        v-if="showPvPrice || showBatPrice || showCpPrice || showFeedInPrice"
        :title="sourcePricesTitle"
      >
        <div>
          <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
            <openwb-base-alert subtype="info">
              Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
              befindet.
            </openwb-base-alert>
          </div>
          <div v-else>
            <openwb-base-alert
              v-if="sourcePricesHelp"
              subtype="info"
            >
              {{ sourcePricesHelp }}
            </openwb-base-alert>
            <div
              v-if="showPvPrice"
              class="source-price-group"
            >
              <openwb-base-number-input
                title="Preis für Erzeugung"
                :step="0.001"
                :precision="3"
                unit="ct/kWh"
                :min="0"
                required
                :model-value="sourcePrice('pv_price')"
                @update:model-value="setSourcePrice('pv_price', $event)"
              />
              <openwb-base-setting-element>
                <template #title> Hilfsrechner </template>
                <openwb-base-click-button
                  class="btn-secondary btn-sm w-auto px-4"
                  @button-clicked="showPvCalculator = !showPvCalculator"
                >
                  {{ showPvCalculator ? "Ausblenden" : "Einblenden" }}
                </openwb-base-click-button>
              </openwb-base-setting-element>
              <openwb-price-calculator
                v-if="showPvCalculator"
                type="pv"
                @apply="applyCalculatedPrice('pv_price', $event)"
              />
            </div>
            <div
              v-if="showBatPrice"
              class="source-price-group"
            >
              <openwb-base-number-input
                title="Preis für Speicherentladung"
                :step="0.001"
                :precision="3"
                unit="ct/kWh"
                :min="0"
                required
                :model-value="sourcePrice('bat_price')"
                @update:model-value="setSourcePrice('bat_price', $event)"
              />
              <openwb-base-setting-element>
                <template #title> Hilfsrechner </template>
                <openwb-base-click-button
                  class="btn-secondary btn-sm w-auto px-4"
                  @button-clicked="showBatCalculator = !showBatCalculator"
                >
                  {{ showBatCalculator ? "Ausblenden" : "Einblenden" }}
                </openwb-base-click-button>
              </openwb-base-setting-element>
              <openwb-price-calculator
                v-if="showBatCalculator"
                type="bat"
                @apply="applyCalculatedPrice('bat_price', $event)"
              />
            </div>
            <div
              v-if="showCpPrice"
              class="source-price-group"
            >
              <openwb-base-number-input
                title="Preis für Rückspeisung aus Ladepunkten"
                :step="0.001"
                :precision="3"
                unit="ct/kWh"
                :min="0"
                required
                :model-value="sourcePrice('cp_price')"
                @update:model-value="setSourcePrice('cp_price', $event)"
              >
                <template #help>
                  Preis für Strom, den ein bidirektionales Fahrzeug an einem Ladepunkt zurückspeist und der in einem
                  anderen Ladevorgang wieder geladen wird. Standard: 0 ct/kWh.
                </template>
              </openwb-base-number-input>
            </div>
            <div
              v-if="showFeedInPrice"
              class="source-price-group"
            >
              <openwb-base-number-input
                title="Einspeisevergütung"
                :step="0.001"
                :precision="3"
                unit="ct/kWh"
                :min="0"
                required
                :model-value="sourcePrice('feed_in_price')"
                @update:model-value="setSourcePrice('feed_in_price', $event)"
              />
            </div>
          </div>
        </div>
      </openwb-base-card>

      <openwb-base-card
        v-if="showPriceHistory"
        title="Preisverlauf"
      >
        <openwb-base-alert
          v-if="!hasChartData"
          subtype="info"
        >
          Es liegen noch keine Preisdaten vor.
        </openwb-base-alert>
        <openwb-time-series-chart
          v-else
          :datasets="chartDatasets"
          y-axis-label="Preis (ct/kWh)"
          :y-axis-begin-at-zero="true"
          :tooltip-decimals="2"
          :min-height="480"
        />
      </openwb-base-card>
      <openwb-base-submit-buttons
        form-name="electricityPricesConfigForm"
        @save="saveElectricityPricesConfiguration"
        @reset="$emit('reset')"
      />
    </form>
  </div>
</template>

<script>
import ComponentState from "../components/mixins/ComponentState.vue";
import { activePriceChannels, priceChartDatasets } from "../components/electricity_pricing/priceChannels.js";
import EnergyHardware, { HARDWARE_TOPICS } from "../components/mixins/EnergyHardware.vue";
import OpenwbFlexibleTariffProxy from "../components/electricity_pricing/flexible_tariffs/OpenwbFlexibleTariffProxy.vue";
import OpenwbGridFeeProxy from "../components/electricity_pricing/grid_fees/OpenwbGridFeeProxy.vue";
import OpenwbPriceCalculator from "../components/electricity_pricing/PriceCalculator.vue";
import OpenwbPricingStatus from "../components/electricity_pricing/PricingStatus.vue";
import OpenwbTimeSeriesChart from "../components/OpenwbTimeSeriesChart.vue";

// Rückfallpreis des Backends, solange kein Stromtarif eingerichtet ist (€/Wh)
const FALLBACK_GRID_PRICE = 0.0003;
const PRICE_TYPE_OPTIONS = [
  { value: "none", text: "- kein Stromtarif -" },
  { value: "fixed", text: "Fester Preis" },
  { value: "time_dependent", text: "Zeitabhängiger Tarif (HT/NT)" },
  { value: "dynamic", text: "Dynamischer Tarif (Börsenpreis)" },
];
// "A, B und C"
function joinList(items, lastSeparator = "und") {
  return items.length > 1
    ? `${items.slice(0, -1).join(", ")} ${lastSeparator} ${items[items.length - 1]}`
    : (items[0] ?? "");
}
const PRICE_SOURCES = ["flexible_tariff", "grid_fee", "pv_price", "bat_price", "feed_in_price", "cp_price"];

export default {
  name: "OpenwbElectricityPricesConfigView",
  components: {
    OpenwbFlexibleTariffProxy,
    OpenwbGridFeeProxy,
    OpenwbPriceCalculator,
    OpenwbPricingStatus,
    OpenwbTimeSeriesChart,
  },
  mixins: [ComponentState, EnergyHardware],
  emits: ["save", "reset"],
  data() {
    const mqttTopics = [
      ...HARDWARE_TOPICS,
      { topic: "openWB/general/extern", writeable: false },
      { topic: "openWB/general/prices/cost_mode", writeable: true },
      { topic: "openWB/general/prices/fixed_price", writeable: true },
      { topic: "openWB/optional/ep/configured", writeable: false },
      { topic: "openWB/optional/ep/get/prices", writeable: false },
      { topic: "openWB/system/configurable/flexible_tariffs", writeable: false },
      { topic: "openWB/system/configurable/grid_fees", writeable: false },
    ];
    PRICE_SOURCES.forEach((source) => {
      mqttTopics.push({ topic: `openWB/optional/ep/${source}/provider`, writeable: true });
      mqttTopics.push({ topic: `openWB/optional/ep/${source}/get/prices`, writeable: false });
    });
    // Status nur für Stromtarif und Netzentgelte
    ["flexible_tariff", "grid_fee"].forEach((source) => {
      ["fault_state", "fault_str", "last_update_time", "next_query_time"].forEach((name) => {
        mqttTopics.push({ topic: `openWB/optional/ep/${source}/get/${name}`, writeable: false });
      });
    });
    return {
      mqttTopics,
      priceTypeOptions: PRICE_TYPE_OPTIONS,
      showPvCalculator: false,
      showBatCalculator: false,
      // gewählte Art des Stromtarifs, solange noch kein Anbieter ausgewählt ist
      chosenPriceType: undefined,
    };
  },
  computed: {
    flexibleTariffList() {
      return this.$store.state.mqtt["openWB/system/configurable/flexible_tariffs"];
    },
    gridFeeList() {
      return this.$store.state.mqtt["openWB/system/configurable/grid_fees"];
    },
    selectedPriceType() {
      const type = this.flexibleTariffProvider?.type;
      if (type) {
        const entry = (this.flexibleTariffList || []).find((element) => element.value === type);
        if (entry?.price_type) {
          return entry.price_type;
        }
      }
      return this.chosenPriceType ?? "none";
    },
    providersOfSelectedPriceType() {
      return (this.flexibleTariffList || []).filter(
        (element) => element.value && element.price_type === this.selectedPriceType,
      );
    },
    providerOptionsOfSelectedPriceType() {
      const noProvider = (this.flexibleTariffList || []).filter((element) => !element.value);
      return [...noProvider, ...this.providersOfSelectedPriceType];
    },
    flexibleTariffProvider() {
      return this.$store.state.mqtt["openWB/optional/ep/flexible_tariff/provider"];
    },
    gridFeeProvider() {
      return this.$store.state.mqtt["openWB/optional/ep/grid_fee/provider"];
    },
    // Erzeugung, Speicher und Rückspeisung gehen nur bei Strommix in die Ladekosten ein
    costModeIsMix() {
      return this.$store.state.mqtt["openWB/general/prices/cost_mode"] === "mix";
    },
    showPvPrice() {
      return this.costModeIsMix && this.hasInverter;
    },
    showBatPrice() {
      return this.costModeIsMix && this.hasBattery;
    },
    showCpPrice() {
      return this.costModeIsMix && this.hasBidiChargePoint;
    },
    showFeedInPrice() {
      return this.hasInverter;
    },
    sourcePricesTitle() {
      const names = [
        this.showPvPrice && "Erzeugung",
        this.showBatPrice && "Speicherentladung",
        this.showCpPrice && "Rückspeisung",
        this.showFeedInPrice && "Einspeisevergütung",
      ].filter(Boolean);
      return joinList(names);
    },
    sourcePricesHelp() {
      const mix = [
        { shown: this.showPvPrice, price: "Preis für Erzeugung", source: "PV-Anlage" },
        { shown: this.showBatPrice, price: "Preis für Speicherentladung", source: "Speicher" },
        { shown: this.showCpPrice, price: "Preis für Rückspeisung aus Ladepunkten", source: "entladenden Fahrzeugen" },
      ].filter((entry) => entry.shown);
      if (mix.length === 0) {
        return "";
      }
      const calculable = [this.showPvPrice && "Erzeugung", this.showBatPrice && "Speicherentladung"].filter(Boolean);
      let text = `Mit dem ${joinList(
        mix.map((entry) => entry.price),
        "und dem",
      )} wird der Strom aus ${joinList(
        mix.map((entry) => entry.source),
      )} bewertet, wenn die Ladekosten nach dem Strommix berechnet werden.`;
      if (calculable.length === 1) {
        text += ` Der Preis für ${calculable[0]} kann mit einem Hilfsrechner ermittelt werden.`;
      } else if (calculable.length > 1) {
        text += ` Die Preise für ${joinList(calculable)} können mit einem Hilfsrechner ermittelt werden.`;
      }
      return text;
    },
    // wie preisbasiertes Laden im Core: ein Stromtarif mit wechselnden Preisen oder Netzentgelte
    showPriceHistory() {
      return (this.flexibleTariffProvider?.type && this.selectedPriceType !== "fixed") || !!this.gridFeeProvider?.type;
    },
    fallbackPriceText() {
      return `${(FALLBACK_GRID_PRICE * 100000).toFixed(0)} ct/kWh`;
    },
    chartDatasets() {
      const epValue = (path) => this.$store.state.mqtt[`openWB/optional/ep/${path}`];
      return priceChartDatasets(epValue, activePriceChannels(epValue, this.availableHardware)).filter(
        (dataset) => dataset.data.length > 0,
      );
    },
    hasChartData() {
      return this.chartDatasets.length > 0;
    },
  },
  methods: {
    saveElectricityPricesConfiguration() {
      this.$emit("save", this.mqttTopicsToPublish);
    },
    sourcePrice(source) {
      const price = this.$store.state.mqtt[`openWB/optional/ep/${source}/provider`]?.configuration?.default_price;
      return price === undefined ? undefined : parseFloat((price * 100000).toFixed(4));
    },
    setSourcePrice(source, value) {
      this.updateState(
        `openWB/optional/ep/${source}/provider`,
        parseFloat((value / 100000).toFixed(8)),
        "configuration.default_price",
      );
    },
    applyCalculatedPrice(source, ctPerKwh) {
      this.setSourcePrice(source, ctPerKwh);
      if (source === "pv_price") {
        this.showPvCalculator = false;
      } else {
        this.showBatCalculator = false;
      }
    },
    triggerUpdate(source) {
      this.$root.doPublish(`openWB/set/optional/ep/${source}/get/force_update`, true, false);
    },
    getDefaultConfiguration(list, type) {
      const defaults = list.find((element) => element.value == type);
      if (defaults && Object.prototype.hasOwnProperty.call(defaults, "defaults")) {
        return JSON.parse(JSON.stringify(defaults.defaults));
      }
      console.warn("no default configuration found for provider type!", type);
      return {};
    },
    updateSelectedPriceType($event) {
      this.chosenPriceType = $event;
      const providers = (this.flexibleTariffList || []).filter(
        (element) => element.value && element.price_type === $event,
      );
      // bei nur einem Anbieter (z. B. fester Preis) wird dieser direkt ausgewählt
      this.updateSelectedFlexibleTariff(providers.length === 1 ? providers[0].value : null);
    },
    updateSelectedFlexibleTariff($event) {
      this.updateState("openWB/optional/ep/flexible_tariff/provider", $event, "type");
      this.updateState(
        "openWB/optional/ep/flexible_tariff/provider",
        this.getDefaultConfiguration(this.flexibleTariffList, $event),
      );
    },
    updateSelectedGridFee($event) {
      this.updateState("openWB/optional/ep/grid_fee/provider", $event, "type");
      this.updateState("openWB/optional/ep/grid_fee/provider", this.getDefaultConfiguration(this.gridFeeList, $event));
    },
    updateConfiguration(key, event) {
      this.updateState(key, event.value, event.object);
    },
  },
};
</script>

<style scoped>
.source-price-group + .source-price-group {
  margin-top: 1rem;
  padding-top: 1rem;
  border-top: 1px solid var(--bs-border-color, #dee2e6);
}
</style>
