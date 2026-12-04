<template>
  <div class="consumer-daikin-homehub-air2air">
    <openwb-base-heading> Einstellungen für Daikin Air2Air (HomeHub EKRHH) </openwb-base-heading>
    <openwb-base-alert subtype="info">
      Für die HomeHub-Anbindung (EKRHH-Adapter) von Daikin Air2Air-Klimaanlagen. Es steht keine Leistungsmessung zur
      Verfügung - wer den Verbrauch erfassen will, braucht eine separate Leistungsmessung (z.&nbsp;B.
      Zwischenzähler/Smart-Plug), die diesem Verbraucher zugeordnet wird.
    </openwb-base-alert>
    <openwb-base-text-input
      title="IP oder Hostname"
      subtype="host"
      required
      :model-value="consumer.configuration.ip_address"
      @update:model-value="updateConfiguration($event, 'configuration.ip_address')"
    />
    <openwb-base-number-input
      title="Port"
      required
      :min="1"
      :max="65535"
      :model-value="consumer.configuration.port"
      @update:model-value="updateConfiguration($event, 'configuration.port')"
    />
    <openwb-base-number-input
      title="Modbus ID"
      required
      :min="1"
      :max="255"
      :model-value="consumer.configuration.modbus_id"
      @update:model-value="updateConfiguration($event, 'configuration.modbus_id')"
    />
    <openwb-base-alert subtype="info">
      <p>
        Im Folgenden werden die Smart-Grid-Zustände festgelegt, die bei Aus- bzw. Einschalten an den HomeHub gesendet
        werden. Es können nur Kombinationen ausgewählt werden, bei denen im eingeschalteten Zustand mehr Leistung als im
        ausgeschalteten Zustand verbraucht wird.
      </p>
      <p>Beispiel A: 1 und 0. Anlage läuft nur bei PV-Überschuss.</p>
      <p>Beispiel B: 0 und 2. Anlage läuft durchgehend und erhöht die Leistungsaufnahme bei PV-Überschuss.</p>
    </openwb-base-alert>
    <openwb-base-select-input
      title="SG-Zustand, wenn ausgeschaltet"
      not-selected="Bitte auswählen"
      required
      :options="[
        { value: 0, text: '0 - Freier Betrieb' },
        { value: 1, text: '1 - Zwangsabschaltung' },
      ]"
      :model-value="consumer.configuration.switch_off_state"
      @update:model-value="setSwitchOffState($event)"
    />
    <openwb-base-select-input
      title="SG-Zustand, wenn eingeschaltet"
      not-selected="Bitte auswählen"
      required
      :options="[
        { value: 0, text: '0 - Freier Betrieb' },
        { value: 2, text: '2 - Empfehlung ein (Boost um 1 Kelvin)' },
        { value: 3, text: '3 - Erzwungen ein (Boost um 2 Kelvin)' },
      ]"
      :model-value="consumer.configuration.switch_on_state"
      @update:model-value="setSwitchOnState($event)"
    />
  </div>
</template>

<script>
import ConsumerConfigMixin from "../../ConsumerConfigMixin.vue";

export default {
  name: "ConsumerDaikinHomehubAir2air",
  mixins: [ConsumerConfigMixin],
  methods: {
    // Verriegelung: "Freier Betrieb" (0) für Ein und Aus gleichzeitig hätte keine Wirkung.
    setSwitchOffState(value) {
      this.updateConfiguration(value, "configuration.switch_off_state");
      if (value === 0 && this.consumer.configuration.switch_on_state === 0) {
        this.updateConfiguration(2, "configuration.switch_on_state");
      }
    },
    setSwitchOnState(value) {
      this.updateConfiguration(value, "configuration.switch_on_state");
      if (value === 0 && this.consumer.configuration.switch_off_state === 0) {
        this.updateConfiguration(1, "configuration.switch_off_state");
      }
    },
  },
};
</script>
