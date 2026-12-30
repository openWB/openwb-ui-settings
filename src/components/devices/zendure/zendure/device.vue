<template>
  <div class="device-zendure">
    <openwb-base-heading>Einstellungen für Zendure</openwb-base-heading>
    <openwb-base-text-input
      title="IP oder Hostname"
      subtype="host"
      required
      :model-value="device.configuration.url"
      @update:model-value="updateConfiguration($event, 'configuration.url')"
    />
    <openwb-base-text-input
      title="Seriennummer"
      :model-value="device.configuration.serial"
      @update:model-value="updateConfiguration($event, 'configuration.serial')"
    >
      <template #help>
        Nur für die aktive Speichersteuerung durch openWB, ohne Seriennummer wird der Speicher nur ausgelesen. Die
        Seriennummer steht in der Zendure-App in den Geräteeinstellungen. Zusätzlich muss die lokale API aktiviert sein:
        In der Zendure-App ein HEMS hinzufügen und wieder verlassen.
      </template>
    </openwb-base-text-input>
  </div>
</template>

<script>
import DeviceConfigMixin from "../../DeviceConfigMixin.vue";

export default {
  name: "DeviceZendure",
  mixins: [DeviceConfigMixin],
};
</script>
