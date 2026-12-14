<template>
  <div class="vehicle-soc-homeassistant">
    <openwb-base-text-input
      title="URL"
      subtype="url"
      required
      :model-value="vehicle.configuration.url"
      @update:model-value="updateConfiguration($event, 'configuration.url')"
    >
      <template #help>
        Es wird eine komplette URL erwartet mit Angaben zum Protokoll, IP oder Hostnamen und idealerweise Port.
        Beispiel: http://192.168.1.1:8123
      </template>
    </openwb-base-text-input>
    <openwb-base-text-input
      title="Token"
      subtype="password"
      required
      :model-value="vehicle.configuration.token"
      @update:model-value="updateConfiguration($event, 'configuration.token')"
    >
      <template #help>
        Das Token kann in HomeAssistant hier erstellt werden:<br />
        "Dein Profil" → oberer Reiter "Sicherheit" → ganz unten "Langlebiges Zugriffstoken erstellen"
      </template>
    </openwb-base-text-input>
    <openwb-base-text-input
      title="Entitäts-ID SoC"
      subtype="text"
      required
      :model-value="vehicle.configuration.entity_soc"
      @update:model-value="updateConfiguration($event, 'configuration.entity_soc')"
    >
      <template #help>
        Die Entitäts ID findet sich im HomeAssistant unter "Einstellungen" → "Geräte & Dienste" → im oberen Reiter
        "Entitäten" auswählen
      </template>
    </openwb-base-text-input>
    <openwb-base-text-input
      title="Entitäts-ID Reichweite"
      subtype="text"
      :model-value="vehicle.configuration.entity_range"
      @update:model-value="updateConfiguration($event, 'configuration.entity_range')"
    >
      <template #help>
        Die Entitäts ID findet sich im HomeAssistant unter "Einstellungen" → "Geräte & Dienste" → im oberen Reiter
        "Entitäten" auswählen
      </template>
    </openwb-base-text-input>
    <openwb-base-text-input
      title="Entitäts-ID Kilometerstand"
      subtype="text"
      :model-value="vehicle.configuration.entity_odometer"
      @update:model-value="updateConfiguration($event, 'configuration.entity_odometer')"
    >
      <template #help>
        Die Entitäts ID findet sich im HomeAssistant unter "Einstellungen" → "Geräte & Dienste" → im oberen Reiter
        "Entitäten" auswählen
      </template>
    </openwb-base-text-input>
    <openwb-vehicle-calculate-soc-input
      :model-value="vehicle.configuration.calculate_soc"
      @update:model-value="updateConfiguration($event, 'configuration.calculate_soc')"
    >
      Derzeit notwendig für Peugeot, Opel, Citroen und DS.
    </openwb-vehicle-calculate-soc-input>
  </div>
</template>

<script>
import VehicleConfigMixin from "../VehicleConfigMixin.vue";
import OpenwbVehicleCalculateSocInput from "../OpenwbVehicleCalculateSocInput.vue";

export default {
  name: "VehicleSocHomeAssistant",
  components: { OpenwbVehicleCalculateSocInput },
  mixins: [VehicleConfigMixin],
};
</script>
