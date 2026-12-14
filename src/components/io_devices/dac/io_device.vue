<template>
  <div class="io-device-dac">
    <openwb-base-alert subtype="info">
      Der Digital-Analog-Wandler (DAC) wird per Modbus TCP angesteuert. Je nach Modell stehen ein oder mehrere
      Analogausgänge mit 0-10V oder 0-20mA zur Verfügung. Die Ausgänge werden in Prozent des gewählten Wertebereichs
      (0-100%) gesetzt, zum Beispiel von einem Verbraucher vom Typ "Analogausgang (I/O-Gerät)".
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
      @update:model-value="updateConfiguration($event, 'configuration.model')"
    >
      <template #help>
        Je nach Modell wird das angeschlossene Gerät mit einem Signal von 0-10V (Spannung) oder 0-20mA (Strom)
        gesteuert. Die Ausgänge des gewählten Modells werden nach dem Speichern automatisch übernommen.
      </template>
    </openwb-base-select-input>
    <div v-if="selectedModel">
      <openwb-base-heading>Ausgänge von "{{ selectedModel.text }}"</openwb-base-heading>
      <openwb-base-button-group-input
        v-for="output in selectedModel.outputs"
        :key="output"
        :title="`Ausgang ${output}: Wertebereich`"
        :buttons="rangeButtons"
        :model-value="isFullSignalRange(output)"
        @update:model-value="updateConfiguration($event, `configuration.full_signal_range.${output}`)"
      >
        <template #help>
          Standardmäßig wird der Bereich {{ rangeText(false) }} ("Live Zero") genutzt. Werte unterhalb von
          {{ valueText(selectedSignal.liveZero) }} signalisieren dem angeschlossenen Gerät einen Verbindungsfehler.
          Falls erforderlich, kann auch der komplette Bereich {{ rangeText(true) }} genutzt werden. Bitte beachte, dass
          dies je nach angeschlossenem Gerät zu einer anderen Leistungsregelung führt.<br />
          Die Werte 0-100% beziehen sich auf den gewählten Bereich: 0 entspricht
          {{ valueText(rangeMin(output)) }}, 100 entspricht {{ valueText(selectedSignal.max) }}.<br />
          Der Ausgang kann manuell per MQTT gesetzt werden. Topic:<br />
          <openwb-base-copy-to-clipboard
            class="text-info"
            tooltip="Topic kopieren"
          >
            {{ manualTopic(output) }}
          </openwb-base-copy-to-clipboard>
          <br />
          Als Wert wird eine Zahl von 0 bis 100 akzeptiert, Nachkommastellen werden gerundet. Beispiel:
          <span class="text-info">50</span> (entspricht {{ valueText(rangeMin(output) + rangeSpan(output) / 2) }})<br />
          Der Wert wird einmalig gesetzt. Wird der Ausgang auch von einem Verbraucher gesteuert, überschreibt dieser ihn
          im nächsten Regelzyklus wieder.
        </template>
      </openwb-base-button-group-input>
    </div>
  </div>
</template>

<script>
import OpenwbIoDeviceConfigMixin from "../OpenwbIoDeviceConfigMixin.vue";

const SIGNALS = {
  voltage: { unit: "V", max: 10, liveZero: 1 },
  current: { unit: "mA", max: 20, liveZero: 4 },
};

const MODELS = [
  { value: "N4Dac02", text: "N4Dac02", signal: "voltage", outputs: ["AO1"] },
  { value: "DA02", text: "DA02", signal: "voltage", outputs: ["AO1"] },
  { value: "M120T", text: "M120T", signal: "voltage", outputs: ["AO1", "AO2"] },
  { value: "AA02B", text: "AA02B", signal: "current", outputs: ["AO1"] },
];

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
    selectedSignal() {
      return this.selectedModel ? SIGNALS[this.selectedModel.signal] : undefined;
    },
    rangeButtons() {
      return [
        { text: `Standard (${this.rangeText(false)})`, buttonValue: false },
        { text: `Komplett (${this.rangeText(true)})`, buttonValue: true },
      ];
    },
  },
  methods: {
    isFullSignalRange(output) {
      return this.ioDevice.configuration.full_signal_range?.[output] === true;
    },
    rangeMin(output) {
      return this.isFullSignalRange(output) ? 0 : this.selectedSignal.liveZero;
    },
    rangeSpan(output) {
      return this.selectedSignal.max - this.rangeMin(output);
    },
    rangeText(fullSignalRange) {
      const min = fullSignalRange ? 0 : this.selectedSignal.liveZero;
      return `${min}-${this.selectedSignal.max}${this.selectedSignal.unit}`;
    },
    valueText(value) {
      return `${String(value).replace(".", ",")}${this.selectedSignal.unit}`;
    },
    manualTopic(output) {
      return `openWB/set/system/io/${this.ioDevice.id}/set/manual/analog_output/${output}`;
    },
  },
};
</script>
