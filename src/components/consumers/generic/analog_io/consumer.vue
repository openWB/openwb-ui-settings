<template>
  <div class="consumer-generic-analog-io">
    <openwb-base-heading>Einstellungen für Verbraucher mit Analogausgang</openwb-base-heading>
    <openwb-base-alert subtype="info">
      Die Leistungsvorgabe des Verbrauchers wird als Prozentwert an einen analogen Ausgang eines I/O-Geräts übergeben,
      zum Beispiel an einen Digital-Analog-Wandler (DAC). 0W entsprechen 0%, die beim Verbraucher unter "Maximale
      Leistung" eingestellte Leistung entspricht 100%. Der Wertebereich des Ausgangs (zum Beispiel 1-10V oder 0-10V)
      wird beim I/O-Gerät eingestellt.
    </openwb-base-alert>
    <openwb-base-alert
      v-if="analogOutputOptions.length === 0"
      subtype="warning"
    >
      Es ist kein I/O-Gerät mit analogen Ausgängen eingerichtet. Bitte lege zuerst unter "Konfiguration - Ein- und
      Ausgänge" ein entsprechendes Gerät an, zum Beispiel einen Digital-Analog-Wandler (DAC).
    </openwb-base-alert>
    <openwb-base-alert
      v-else-if="configuredOutputMissing"
      subtype="danger"
    >
      Der konfigurierte Ausgang "{{ consumer.configuration.analog_output }}" des I/O-Geräts mit der ID
      {{ consumer.configuration.io_device }} ist nicht mehr vorhanden. Bitte wähle einen anderen Ausgang aus.
    </openwb-base-alert>
    <openwb-base-select-input
      title="Analoger Ausgang"
      not-selected="Bitte auswählen"
      :empty-value="null"
      required
      :options="analogOutputOptions"
      :model-value="selectedOutput"
      @update:model-value="updateOutput($event)"
    >
      <template #help>
        Bitte den analogen Ausgang eines I/O-Geräts auswählen, an den die Leistungsvorgabe übergeben wird. Wird ein
        Ausgang von mehreren Verbrauchern verwendet, überschreiben sie sich gegenseitig.
      </template>
    </openwb-base-select-input>
  </div>
</template>

<script>
import ConsumerConfigMixin from "../../ConsumerConfigMixin.vue";
import ComponentState from "../../../mixins/ComponentState.vue";

export default {
  name: "ConsumerGenericAnalogIo",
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
    analogOutputOptions() {
      return this.ioDevices.flatMap((ioDevice) =>
        Object.keys(ioDevice.output?.analog ?? {}).map((analogOutput) => ({
          value: `${ioDevice.id}/${analogOutput}`,
          text: `${ioDevice.name} (ID: ${ioDevice.id}) - ${analogOutput}`,
          ioDevice: ioDevice.id,
          analogOutput: analogOutput,
        })),
      );
    },
    selectedOption() {
      return this.analogOutputOptions.find(
        (option) =>
          option.ioDevice === this.consumer.configuration.io_device &&
          option.analogOutput === this.consumer.configuration.analog_output,
      );
    },
    selectedOutput() {
      return this.selectedOption?.value ?? null;
    },
    configuredOutputMissing() {
      return (
        this.consumer.configuration.io_device != null &&
        this.consumer.configuration.analog_output != null &&
        this.selectedOption === undefined
      );
    },
  },
  methods: {
    updateOutput(value) {
      const option = this.analogOutputOptions.find((option) => option.value === value);
      if (option === undefined) {
        return;
      }
      this.updateConfiguration(option.ioDevice, "configuration.io_device");
      this.updateConfiguration(option.analogOutput, "configuration.analog_output");
    },
  },
};
</script>
