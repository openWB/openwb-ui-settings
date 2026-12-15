<template>
  <div>
    <openwb-base-heading> Einstellungen für I/O-Modul "{{ ioDevice.name }}" </openwb-base-heading>
    <openwb-base-alert
      v-if="analogOutputTopics.length > 0 || digitalOutputTopics.length > 0"
      subtype="info"
    >
      Die Ausgänge können über die folgenden Topics manuell per MQTT geschaltet werden. Falls Ausgänge in Aktionen
      konfiguriert oder von Verbrauchern gesteuert werden, überschreibt das manuelle Setzen den Status.
      <div
        v-if="analogOutputTopics.length > 0"
        class="mt-2"
      >
        <strong>Analoge Ausgänge</strong>
        <ul class="mb-1">
          <li
            v-for="topic in analogOutputTopics"
            :key="topic"
          >
            <openwb-base-copy-to-clipboard
              class="text-info"
              tooltip="Topic kopieren"
            >
              {{ topic }}
            </openwb-base-copy-to-clipboard>
          </li>
        </ul>
        Als Wert wird eine Zahl von 0 bis 100 akzeptiert.<br />
        Beispiele:
        <span class="text-info">50</span>
        (int),
        <span class="text-info">50.5</span>
        (float)
      </div>
      <div
        v-if="digitalOutputTopics.length > 0"
        class="mt-2"
      >
        <strong>Digitale Ausgänge</strong>
        <ul class="mb-1">
          <li
            v-for="topic in digitalOutputTopics"
            :key="topic"
          >
            <openwb-base-copy-to-clipboard
              class="text-info"
              tooltip="Topic kopieren"
            >
              {{ topic }}
            </openwb-base-copy-to-clipboard>
          </li>
        </ul>
        Als Wert wird ein boolean als json oder 0/1 akzeptiert.<br />
        Beispiel:
        <span class="text-info">false</span>
      </div>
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
    analogOutputTopics() {
      return Object.keys(this.ioDevice.output?.analog ?? {}).map(
        (output) => `openWB/set/system/io/${this.ioDevice.id}/set/manual/analog_output/${output}`,
      );
    },
    digitalOutputTopics() {
      return Object.keys(this.ioDevice.output?.digital ?? {}).map(
        (output) => `openWB/set/system/io/${this.ioDevice.id}/set/manual/digital_output/${output}`,
      );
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
