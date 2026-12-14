<template>
  <div>
    <openwb-base-heading> Einstellungen für I/O-Modul "{{ ioDevice.name }}" </openwb-base-heading>
    <openwb-base-alert
      v-if="outputs.length"
      subtype="info"
    >
      Die Ausgänge können über die folgenden Topics manuell per MQTT geschaltet werden. Falls Ausgänge in Aktionen
      konfiguriert werden, überschreibt das manuelle Setzen den Status.
      <ul>
        <li
          v-for="output in outputs"
          :key="output"
        >
          <openwb-base-copy-to-clipboard
            class="text-info"
            tooltip="Topic kopieren"
          >
            {{ output }}
          </openwb-base-copy-to-clipboard>
        </li>
      </ul>
      <span v-if="hasDigitalOutputs">
        Bei digitalen Ausgängen wird als Wert ein boolean als json oder 0/1 akzeptiert.<br />
        Beispiel:
        <span class="text-info">false</span>
        <br v-if="hasAnalogOutputs" />
      </span>
      <span v-if="hasAnalogOutputs">
        Bei analogen Ausgängen wird als Wert eine Zahl von 0 bis 100 akzeptiert.<br />
        Beispiele:
        <span class="text-info">50</span>
        (int),
        <span class="text-info">50.5</span>
        (float)
      </span>
    </openwb-base-alert>
    <openwb-base-alert subtype="warning">
      Ist die <strong>Benutzerverwaltung</strong> aktiviert und sollen die Ausgänge über MQTT gesteuert werden, dann
      muss ein Benutzer mit Schreibrechten für die entsprechenden Topics angelegt werden, damit openWB die Daten
      akzeptiert. Hierfür werden automatisch die benötigten Berechtigungen in der Rolle
      <strong>"Daten: Ein-/Ausgangs Gerät '{{ ioDevice.name }}' ({{ ioDevice.id }}) MQTT-Input"</strong> angelegt, die
      einem Benutzer zugewiesen werden kann.
    </openwb-base-alert>
    <component
      :is="myComponent"
      :io-device="ioDevice"
      @update:configuration="updateConfiguration($event)"
      @send-command="sendCommand($event)"
    />
  </div>
</template>

<script>
import { defineAsyncComponent } from "vue";
import OpenwbIoDeviceConfigFallback from "./OpenwbIoDeviceConfigFallback.vue";

export default {
  name: "OpenwbIoDeviceProxy",
  props: {
    ioDevice: { type: Object, required: true },
  },
  emits: ["update:configuration", "sendCommand"],
  computed: {
    myComponent() {
      console.debug(`loading io device: ${this.ioDevice.type}`);
      return defineAsyncComponent({
        loader: () => import(`./${this.ioDevice.type}/io_device.vue`),
        errorComponent: OpenwbIoDeviceConfigFallback,
      });
    },
    outputs() {
      const outputs = [];
      if (this.ioDevice.output) {
        if (this.ioDevice.output.analog) {
          for (const key in this.ioDevice.output.analog) {
            outputs.push(`openWB/set/system/io/${this.ioDevice.id}/set/manual/analog_output/${key}`);
          }
        }
        if (this.ioDevice.output.digital) {
          for (const key in this.ioDevice.output.digital) {
            outputs.push(`openWB/set/system/io/${this.ioDevice.id}/set/manual/digital_output/${key}`);
          }
        }
      }
      return outputs;
    },
    hasAnalogOutputs() {
      return Object.keys(this.ioDevice.output?.analog ?? {}).length > 0;
    },
    hasDigitalOutputs() {
      return Object.keys(this.ioDevice.output?.digital ?? {}).length > 0;
    },
  },
  methods: {
    // event pass through
    updateConfiguration(event) {
      this.$emit("update:configuration", event);
    },
    // event pass through
    sendCommand(event) {
      this.$emit("sendCommand", event);
    },
  },
};
</script>
