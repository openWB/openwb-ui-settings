<template>
  <div class="display-theme-native">
    <openwb-base-heading>Bediensperre</openwb-base-heading>
    <openwb-base-button-group-input
      title="Bedienung sperren"
      :model-value="displayTheme.configuration.lock_changes"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.lock_changes')"
    >
      <template #help>
        Die Bedienung wird automatisch nach der eingestellten Ausschaltzeit (siehe "Display Standby") wieder gesperrt.
      </template>
    </openwb-base-button-group-input>
    <openwb-base-text-input
      v-if="displayTheme.configuration.lock_changes"
      title="PIN zur Freigabe"
      subtype="password"
      required
      pattern="[0-9]{4,10}"
      :model-value="displayTheme.configuration.lock_changes_code"
      @update:model-value="updateConfiguration($event, 'configuration.lock_changes_code')"
    >
      <template #help> Der PIN muss aus 4 bis 10 Zahlen bestehen. </template>
    </openwb-base-text-input>
    <openwb-base-heading>Ansichten</openwb-base-heading>
    <openwb-base-button-group-input
      title="Übersicht anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('dashboard')"
    />
    <openwb-base-button-group-input
      title="Energiefluss anzeigen"
      :model-value="displayTheme.configuration.enable_energy_flow_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('energy-flow')"
    />
    <openwb-base-button-group-input
      title="Energieverlauf anzeigen"
      :model-value="displayTheme.configuration.enable_energy_graph_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('energy-graph')"
    />
    <openwb-base-button-group-input
      title="PV-Leistung / Preis anzeigen"
      :model-value="displayTheme.configuration.enable_pv_power_price_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('pv_power_price')"
    />
    <openwb-base-button-group-input
      title="Ladepunkte anzeigen"
      :model-value="displayTheme.configuration.enable_charge_points_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('charge-points')"
    />
    <openwb-base-button-group-input
      v-if="displayTheme.configuration.enable_charge_points_view == true"
      title="Einfache Ansicht der Ladepunkte"
      :model-value="displayTheme.configuration.simple_charge_point_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.simple_charge_point_view')"
    />
    <openwb-base-button-group-input
      title="Verbraucher anzeigen"
      :model-value="displayTheme.configuration.enable_consumers_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('consumers')"
    />
    <openwb-base-button-group-input
      title="Speicher anzeigen"
      :model-value="displayTheme.configuration.enable_batteries_view"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="toggleView('batteries')"
    />
    <openwb-base-select-input
      title="Standardansicht"
      not-selected="Bitte auswählen"
      required
      :model-value="displayTheme.configuration.default_view"
      :options="enabledViews"
      @update:model-value="updateConfiguration($event, 'configuration.default_view')"
    >
      <template #help> Die Standardansicht wird beim Start sowie nach einiger Zeit ohne Bedienung angezeigt. </template>
    </openwb-base-select-input>
    <openwb-base-range-input
      title="Wechsel zur Standardansicht"
      :min="0"
      :max="6"
      :step="1"
      :model-value="displayTheme.configuration.default_view_timeout"
      :labels="[
        { value: 0, label: 'Aus' },
        { value: 60, label: '1 Min' },
        { value: 300, label: '5 Min' },
        { value: 600, label: '10 Min' },
        { value: 900, label: '15 Min' },
        { value: 1800, label: '30 Min' },
        { value: 3600, label: '60 Min' },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.default_view_timeout')"
    >
      <template #help> Nach dieser Zeit ohne Bedienung wird die Standardansicht angezeigt. </template>
    </openwb-base-range-input>
    <openwb-base-heading>
      Datenauswahl
      <template #help>
        Hier kann festgelegt werden, welche Daten in den Ansichten "Übersicht" und "Energiefluss" angezeigt werden.
      </template>
    </openwb-base-heading>
    <openwb-base-button-group-input
      title="EVU anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_card_grid"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.enable_dashboard_card_grid')"
    />
    <openwb-base-button-group-input
      title="Hausverbrauch anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_card_home_consumption"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.enable_dashboard_card_home_consumption')"
    />
    <openwb-base-button-group-input
      title="PV anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_card_inverter_sum"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.enable_dashboard_card_inverter_sum')"
    />
    <openwb-base-button-group-input
      title="Batteriespeicher anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_card_battery_sum"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.enable_dashboard_card_battery_sum')"
    />
    <openwb-base-button-group-input
      title="Ladepunkte anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_card_charge_point_sum"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.enable_dashboard_card_charge_point_sum')"
    />
    <openwb-base-button-group-input
      title="Verbraucher anzeigen"
      :model-value="displayTheme.configuration.enable_dashboard_card_consumers"
      :buttons="[
        {
          buttonValue: false,
          text: 'Aus',
          class: 'btn-outline-danger',
        },
        {
          buttonValue: true,
          text: 'An',
          class: 'btn-outline-success',
        },
      ]"
      @update:model-value="updateConfiguration($event, 'configuration.enable_dashboard_card_consumers')"
    />
  </div>
</template>

<script>
import DisplayThemeConfigMixin from "../DisplayThemeConfigMixin.vue";

const availableViews = [
  { value: "dashboard", text: "Übersicht", setting: "enable_dashboard_view" },
  { value: "energy-flow", text: "Energiefluss", setting: "enable_energy_flow_view" },
  { value: "charge-points", text: "Ladepunkte", setting: "enable_charge_points_view" },
  { value: "consumers", text: "Verbraucher", setting: "enable_consumers_view" },
  { value: "batteries", text: "Speicher", setting: "enable_batteries_view" },
  { value: "energy-graph", text: "Energieverlauf", setting: "enable_energy_graph_view" },
  { value: "pv_power_price", text: "PV-Leistung / Preis", setting: "enable_pv_power_price_view" },
];

export default {
  name: "DisplayThemeNative",
  mixins: [DisplayThemeConfigMixin],
  computed: {
    enabledViews() {
      return availableViews.filter((view) => this.displayTheme.configuration[view.setting]);
    },
  },
  methods: {
    toggleView(view) {
      if (this.displayTheme.configuration.default_view === view) {
        this.updateConfiguration(undefined, "configuration.default_view");
      }
      const setting = availableViews.find((entry) => entry.value === view).setting;
      this.updateConfiguration(!this.displayTheme.configuration[setting], `configuration.${setting}`);
    },
  },
};
</script>
