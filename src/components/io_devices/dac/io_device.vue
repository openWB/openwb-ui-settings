<template>
  <div class="io-device-dac">
    <openwb-base-alert subtype="info">
      Der Digital-Analog-Wandler (DAC) wird per Modbus TCP angesteuert. Je nach Modell stehen ein oder mehrere
      Analogausgänge mit 0-10V oder 0-20mA zur Verfügung. Die analogen Ausgänge werden in Prozent des gewählten
      Wertebereichs (0-100%) gesetzt, zum Beispiel von einem Verbraucher vom Typ "Ausgänge (I/O-Gerät)".
    </openwb-base-alert>
    <openwb-base-text-input
      title="IP oder Hostname"
      subtype="host"
      required
      :model-value="ioDevice.configuration.host"
      @update:model-value="updateConfiguration($event, 'configuration.host')"
    />
    <openwb-base-number-input
      title="Port"
      required
      :min="1"
      :max="65535"
      :model-value="ioDevice.configuration.port"
      @update:model-value="updateConfiguration($event, 'configuration.port')"
    />
    <openwb-base-number-input
      title="Modbus-ID"
      required
      :min="1"
      :max="255"
      :model-value="ioDevice.configuration.modbus_id"
      @update:model-value="updateConfiguration($event, 'configuration.modbus_id')"
    />
    <openwb-base-select-input
      title="Modell"
      not-selected="Bitte auswählen"
      :options="modelOptions"
      :model-value="ioDevice.configuration.model"
      @update:model-value="updateModel($event)"
    >
      <template #help>
        Je nach Modell und Ausgang wird das angeschlossene Gerät mit einem Signal von 0-10V (Spannung) oder 0-20mA
        (Strom) gesteuert. Die Ein- und Ausgänge des gewählten Modells werden nach dem Speichern automatisch übernommen.
      </template>
    </openwb-base-select-input>
    <div v-if="selectedModel">
      <openwb-base-heading>Analoge Ausgänge von "{{ selectedModel.text }}"</openwb-base-heading>
      <openwb-base-button-group-input
        v-for="output in selectedModel.analogOutputs"
        :key="output.name"
        :title="`Ausgang ${output.name}: Wertebereich`"
        :buttons="rangeButtons(output)"
        :model-value="isFullSignalRange(output)"
        @update:model-value="updateConfiguration($event, `configuration.full_signal_range.${output.name}`)"
      >
        <template #help>
          Standardmäßig wird der Bereich {{ rangeText(output, false) }} ("Live Zero") genutzt. Werte unterhalb von
          {{ valueText(output, signal(output).liveZero) }} signalisieren dem angeschlossenen Gerät einen
          Verbindungsfehler. Falls erforderlich, kann auch der komplette Bereich {{ rangeText(output, true) }} genutzt
          werden. Bitte beachte, dass dies je nach angeschlossenem Gerät zu einer anderen Leistungsregelung führt.<br />
          Die Werte 0-100% beziehen sich auf den gewählten Bereich: 0 entspricht
          {{ valueText(output, rangeMin(output)) }}, 100 entspricht {{ valueText(output, signal(output).max) }}.<br />
          Der Ausgang kann manuell per MQTT gesetzt werden. Topic:<br />
          <openwb-base-copy-to-clipboard
            class="text-info"
            tooltip="Topic kopieren"
          >
            {{ manualTopic(output) }}
          </openwb-base-copy-to-clipboard>
          <br />
          Als Wert wird eine Zahl von 0 bis 100 akzeptiert, Nachkommastellen werden gerundet. Beispiel:
          <span class="text-info">50</span> (entspricht
          {{ valueText(output, rangeMin(output) + rangeSpan(output) / 2) }})<br />
          Der Wert wird einmalig gesetzt. Wird der Ausgang auch von einem Verbraucher gesteuert, überschreibt dieser ihn
          im nächsten Regelzyklus wieder.
        </template>
      </openwb-base-button-group-input>
      <openwb-base-alert
        v-if="additionalOutputs.length > 0"
        subtype="info"
      >
        Weitere Ausgänge dieses Modells:
        <ul>
          <li
            v-for="line in additionalOutputs"
            :key="line"
          >
            {{ line }}
          </li>
        </ul>
        Sie stehen nach dem Speichern als Ausgänge des I/O-Geräts zur Verfügung, zum Beispiel für Verbraucher mit
        Ausgang eines I/O-Geräts.
      </openwb-base-alert>
      <openwb-base-alert
        v-if="selectedModel.hints?.length > 0"
        subtype="info"
      >
        Hinweise zum Modell:
        <ul>
          <li
            v-for="hint in selectedModel.hints"
            :key="hint"
          >
            {{ hint }}
          </li>
        </ul>
      </openwb-base-alert>
    </div>
  </div>
</template>

<script>
import OpenwbIoDeviceConfigMixin from "../OpenwbIoDeviceConfigMixin.vue";
import { MODELS, SIGNALS } from "./models.js";

export default {
  name: "IoDeviceDac",
  mixins: [OpenwbIoDeviceConfigMixin],
  data() {
    return {
      modelOptions: MODELS.map((model) => ({ value: model.value, text: model.text })),
    };
  },
  computed: {
    selectedModel() {
      return MODELS.find((model) => model.value === this.ioDevice.configuration.model);
    },
    additionalOutputs() {
      const model = this.selectedModel;
      if (model === undefined || !(model.digitalOutputs?.length > 0)) {
        return [];
      }
      return [`Digitale Ausgänge: ${model.digitalOutputs.join(", ")}`];
    },
  },
  methods: {
    updateModel(modelValue) {
      this.updateConfiguration(modelValue, "configuration.model");
      const model = MODELS.find((model) => model.value === modelValue);
      if (model === undefined) {
        return;
      }
      // Die Ausgänge ergeben sich aus dem Modell. Das Backend gleicht sie beim Speichern ebenfalls ab, hier
      // werden sie sofort angepasst, damit auch die Topics im Hinweis zum Gerät zum gewählten Modell passen.
      const pins = (names, value) => Object.fromEntries((names ?? []).map((name) => [name, value]));
      const fullSignalRange = this.ioDevice.configuration.full_signal_range ?? {};
      this.updateConfiguration(
        {
          analog: pins(
            model.analogOutputs.map((output) => output.name),
            0,
          ),
          digital: pins(model.digitalOutputs, false),
        },
        "output",
      );
      this.updateConfiguration(
        Object.fromEntries(model.analogOutputs.map((output) => [output.name, fullSignalRange[output.name] === true])),
        "configuration.full_signal_range",
      );
    },
    signal(output) {
      return SIGNALS[output.signal];
    },
    isFullSignalRange(output) {
      return this.ioDevice.configuration.full_signal_range?.[output.name] === true;
    },
    rangeMin(output) {
      return this.isFullSignalRange(output) ? 0 : this.signal(output).liveZero;
    },
    rangeSpan(output) {
      return this.signal(output).max - this.rangeMin(output);
    },
    rangeText(output, fullSignalRange) {
      const min = fullSignalRange ? 0 : this.signal(output).liveZero;
      return `${min}-${this.signal(output).max}${this.signal(output).unit}`;
    },
    rangeButtons(output) {
      return [
        { text: `Standard (${this.rangeText(output, false)})`, buttonValue: false },
        { text: `Komplett (${this.rangeText(output, true)})`, buttonValue: true },
      ];
    },
    valueText(output, value) {
      return `${String(value).replace(".", ",")}${this.signal(output).unit}`;
    },
    manualTopic(output) {
      return `openWB/set/system/io/${this.ioDevice.id}/set/manual/analog_output/${output.name}`;
    },
  },
};
</script>
