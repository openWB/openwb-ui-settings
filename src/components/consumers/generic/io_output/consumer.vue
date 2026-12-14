<template>
  <div class="consumer-generic-io-output">
    <openwb-base-heading>Einstellungen für Verbraucher mit Ausgang eines I/O-Geräts</openwb-base-heading>
    <openwb-base-alert subtype="info">
      Der Verbraucher steuert genau einen Ausgang eines I/O-Geräts.<br />
      Bei der Verwendung "Stufenlos regelbar" wird die Leistungsvorgabe als Prozentwert an einen analogen Ausgang
      übergeben, zum Beispiel an einen Digital-Analog-Wandler (DAC). 0W entsprechen 0%, die beim Verbraucher unter
      "Maximale Leistung" eingestellte Leistung entspricht 100%. Der Wertebereich des Ausgangs (zum Beispiel 1-10V oder
      0-10V) wird beim I/O-Gerät eingestellt.<br />
      Bei der Verwendung "Schaltbar (Ein/Aus)" oder "Dauerverbraucher" wird ein digitaler Ausgang geschaltet, zum
      Beispiel ein Kontakt des Dimm- & Control-Kits.
    </openwb-base-alert>
    <openwb-base-alert
      v-if="outputOptions.length === 0"
      subtype="warning"
    >
      Es ist kein I/O-Gerät mit Ausgängen eingerichtet. Bitte lege zuerst unter "Konfiguration - Ein- und Ausgänge" ein
      entsprechendes Gerät an.
    </openwb-base-alert>
    <openwb-base-alert
      v-else-if="configuredOutputMissing"
      subtype="danger"
    >
      Der konfigurierte Ausgang "{{ consumer.configuration.output }}" des I/O-Geräts mit der ID
      {{ consumer.configuration.io_device }} ist nicht mehr vorhanden. Bitte wähle einen anderen Ausgang aus.
    </openwb-base-alert>
    <openwb-base-alert
      v-if="usageMismatchMessage"
      subtype="danger"
    >
      {{ usageMismatchMessage }}
    </openwb-base-alert>
    <openwb-base-select-input
      title="Ausgang"
      not-selected="Bitte auswählen"
      :empty-value="null"
      required
      :options="outputOptions"
      :model-value="selectedOutput"
      @update:model-value="updateOutput($event)"
    >
      <template #help>
        Bitte den Ausgang eines I/O-Geräts auswählen, der angesteuert wird. Wird ein Ausgang auch von anderen
        Verbrauchern oder I/O-Aktionen verwendet, überschreiben sie sich gegenseitig.
      </template>
    </openwb-base-select-input>
    <openwb-base-button-group-input
      v-if="consumer.configuration.output_type === 'digital'"
      title="Ausgang invertieren"
      :buttons="[
        { buttonValue: false, text: 'Nein', class: 'btn-outline-danger' },
        { buttonValue: true, text: 'Ja', class: 'btn-outline-success' },
      ]"
      :model-value="consumer.configuration.invert === true"
      @update:model-value="updateConfiguration($event, 'configuration.invert')"
    >
      <template #help>
        Standardmäßig ist der Ausgang aktiv, solange der Verbraucher eingeschaltet ist. Ist die Option aktiviert, ist
        der Ausgang stattdessen aktiv, solange der Verbraucher ausgeschaltet ist.
      </template>
    </openwb-base-button-group-input>
  </div>
</template>

<script>
import ConsumerConfigMixin from "../../ConsumerConfigMixin.vue";
import ComponentState from "../../../mixins/ComponentState.vue";

const OUTPUT_TYPES = [
  { key: "analog", label: "analog" },
  { key: "digital", label: "digital" },
];

export default {
  name: "ConsumerGenericIoOutput",
  mixins: [ComponentState, ConsumerConfigMixin],
  data() {
    return {
      mqttTopics: [{ topic: "openWB/system/io/+/config", writeable: false }],
    };
  },
  computed: {
    ioDevices() {
      return Object.values(this.getWildcardTopics("openWB/system/io/+/config")).sort((a, b) => a.id - b.id);
    },
    outputOptions() {
      return this.ioDevices.flatMap((ioDevice) =>
        OUTPUT_TYPES.flatMap((outputType) =>
          Object.keys(ioDevice.output?.[outputType.key] ?? {}).map((output) => ({
            value: `${ioDevice.id}/${outputType.key}/${output}`,
            text: `${ioDevice.name} (ID: ${ioDevice.id}) - ${output} (${outputType.label})`,
            ioDevice: ioDevice.id,
            outputType: outputType.key,
            output: output,
          })),
        ),
      );
    },
    selectedOption() {
      return this.outputOptions.find(
        (option) =>
          option.ioDevice === this.consumer.configuration.io_device &&
          option.outputType === this.consumer.configuration.output_type &&
          option.output === this.consumer.configuration.output,
      );
    },
    selectedOutput() {
      return this.selectedOption?.value ?? null;
    },
    configuredOutputMissing() {
      return (
        this.consumer.configuration.io_device != null &&
        this.consumer.configuration.output_type != null &&
        this.consumer.configuration.output != null &&
        this.selectedOption === undefined
      );
    },
    usageMismatchMessage() {
      if (this.selectedOption === undefined) {
        return undefined;
      }
      const usage = this.consumer.consumerUsage?.type;
      if (usage === "suspendable_tunable" && this.selectedOption.outputType !== "analog") {
        return 'Bei der Verwendung "Stufenlos regelbar" muss ein analoger Ausgang ausgewählt werden.';
      }
      if (["suspendable_onoff", "continuous"].includes(usage) && this.selectedOption.outputType !== "digital") {
        return 'Bei der Verwendung "Schaltbar (Ein/Aus)" und "Dauerverbraucher" muss ein digitaler Ausgang ausgewählt werden.';
      }
      return undefined;
    },
  },
  methods: {
    updateOutput(value) {
      const option = this.outputOptions.find((option) => option.value === value);
      if (option === undefined) {
        return;
      }
      this.updateConfiguration(option.ioDevice, "configuration.io_device");
      this.updateConfiguration(option.outputType, "configuration.output_type");
      this.updateConfiguration(option.output, "configuration.output");
      if (option.outputType !== "digital" && this.consumer.configuration.invert === true) {
        // die Option gilt nur für digitale Ausgänge und soll nicht unbemerkt erhalten bleiben
        this.updateConfiguration(false, "configuration.invert");
      }
    },
  },
};
</script>
