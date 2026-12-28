<template>
  <div class="flexible-tariff-smard">
    <openwb-base-alert subtype="info">
      Börsenstrompreise für Deutschland in Viertelstunden.<br />
      Daten: Bundesnetzagentur | SMARD.de
    </openwb-base-alert>
    <openwb-base-number-input
      title="Aufschlag zum Börsenstrompreis (netto)"
      :min="0"
      :step="0.001"
      :precision="3"
      required
      unit="ct/kWh"
      :model-value="parseFloat((flexibleTariff.configuration.surcharge * 100000).toFixed(4))"
      @update:model-value="updateConfiguration($event / 100000, 'configuration.surcharge')"
    >
      <template #help>
        Die Auswahl (SMARD) kann für alle Stromanbieter ausgewählt werden, die die Börsenstrompreise in einem
        variablen/dynamischen Tarif an die Kunden weitergeben. Das Modul soll es ermöglichen, dass zu tagesaktuellen
        Strompreisen unter Berücksichtigung eines Aufschlags zu günstigen Zeiten automatisch geladen werden kann.
      </template>
    </openwb-base-number-input>
    <openwb-surcharge-calculator
      :saved-items="flexibleTariff.configuration.surcharge_items"
      :grid-fee-included="gridFeeIncluded"
      @apply="applySurcharge"
    />

    <openwb-base-number-input
      title="Börsenpreisobergrenze (netto, optional)"
      :step="0.001"
      :precision="3"
      unit="ct/kWh"
      :model-value="
        flexibleTariff.configuration.price_cap == null
          ? undefined
          : parseFloat((flexibleTariff.configuration.price_cap * 100000).toFixed(4))
      "
      @update:model-value="updateConfiguration($event == null ? null : $event / 100000, 'configuration.price_cap')"
    >
      <template #help>
        Vertragliche Obergrenze für den reinen Börsenpreis, z.B. bei Tarifen mit Preislimit. Der Börsenpreis wird je
        Zeitintervall vor Addition des Aufschlags und der Mehrwertsteuer begrenzt. Der Aufschlag wird nicht gedeckelt.
        Die Obergrenze immer netto eingeben, auch bei Preisart Brutto. Leer lassen für Tarife ohne Preislimit.
      </template>
    </openwb-base-number-input>

    <openwb-base-button-group-input
      title="Preisart"
      :buttons="[
        { buttonValue: true, text: 'Netto' },
        { buttonValue: false, text: 'Brutto' },
      ]"
      :model-value="flexibleTariff.configuration.net"
      @update:model-value="updateConfiguration($event, 'configuration.net')"
    >
      <template #help>
        Netto: Börsenpreise inkl. Aufschlag ohne MwSt<br />
        Brutto: Börsenpreise inkl. Aufschlag mit MwSt
      </template>
    </openwb-base-button-group-input>

    <openwb-base-number-input
      v-if="!flexibleTariff.configuration.net"
      title="Mehrwertsteuer"
      unit="%"
      :min="0"
      :max="50"
      :step="0.01"
      :model-value="flexibleTariff.configuration.tax"
      @update:model-value="updateConfiguration($event, 'configuration.tax')"
    >
      <template #help> Mehrwertsteuer in Prozent (z.B. 19%) </template>
    </openwb-base-number-input>
  </div>
</template>

<script>
import FlexibleTariffConfigMixin from "../FlexibleTariffConfigMixin.vue";
import OpenwbSurchargeCalculator from "../../SurchargeCalculator.vue";

export default {
  name: "FlexibleTariffSmard",
  components: { OpenwbSurchargeCalculator },
  mixins: [FlexibleTariffConfigMixin],
  computed: {
    gridFeeIncluded() {
      const gridFee = this.$store.state.mqtt["openWB/optional/ep/grid_fee/provider"];
      return !gridFee?.type || gridFee.configuration?.included_in_tariff !== false;
    },
  },
  methods: {
    applySurcharge(surcharge, items) {
      this.updateConfiguration(items, "configuration.surcharge_items");
      this.updateConfiguration(surcharge, "configuration.surcharge");
    },
  },
};
</script>
