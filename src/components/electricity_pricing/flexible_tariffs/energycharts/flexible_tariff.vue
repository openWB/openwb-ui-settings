<template>
  <div class="flexible-tariff-energy-charts">
    <openwb-base-alert subtype="info">
      Börsenstrompreise von Energy Charts (energy-charts.info)<br />
      Die Rohdaten werden von Wissenschaftlern des Fraunhofer-Instituts für Solare Energiesysteme ISE aus zahlreichen
      Quellen stündlich oder täglich abgerufen und für die Darstellung aufbereitet.
    </openwb-base-alert>
    <openwb-base-select-input
      title="Land"
      not-selected="Bitte auswählen"
      :options="[
        { value: 'DE-LU', text: 'Deutschland' },
        { value: 'AT', text: 'Österreich' },
        { value: 'CH', text: 'Schweiz' },
      ]"
      :model-value="flexibleTariff.configuration.country"
      @update:model-value="updateConfiguration($event, 'configuration.country')"
    />
    <openwb-base-button-group-input
      v-if="flexibleTariff.configuration.country === 'DE-LU'"
      title="Aufschlag eingeben als"
      :buttons="[
        { buttonValue: false, text: 'Gesamtwert' },
        { buttonValue: true, text: 'Einzelwerte' },
      ]"
      :model-value="flexibleTariff.configuration.surcharge_itemized ?? false"
      @update:model-value="updateItemized($event)"
    >
      <template #help>
        Einzelwerte: Die Zeilen des Preisblatts eintragen, openWB bildet daraus den Aufschlag.
      </template>
    </openwb-base-button-group-input>
    <template v-if="itemized">
      <openwb-base-alert
        v-if="gridFeeIncluded"
        subtype="warning"
      >
        Bei den Netzentgelten „Netzentgelt im Strompreis enthalten“ auf „Nein“ stellen: Der Aufschlag aus Einzelwerten
        enthält kein Netzentgelt, das Netzentgelt-Modul rechnet es vollständig.
      </openwb-base-alert>
      <template
        v-for="(item, index) in surchargeItems"
        :key="item.name"
      >
        <openwb-base-number-input
          :title="`${item.name} (netto)`"
          :min="0"
          :step="0.001"
          :precision="3"
          unit="ct/kWh"
          :readonly="isGridFeeFromModule(item)"
          :model-value="parseFloat((itemPrice(item) * 100000).toFixed(4))"
          @update:model-value="updateItem(index, $event / 100000)"
        >
          <template
            v-if="isGridFeeFromModule(item)"
            #help
          >
            Nur zur Information: Standardpreis aus dem Netzentgelt-Modul, die Netzentgelte rechnet das Modul.
          </template>
        </openwb-base-number-input>
      </template>
    </template>
    <openwb-base-number-input
      title="Aufschlag zum Börsenstrompreis (netto)"
      :min="0"
      :step="0.001"
      :precision="3"
      required
      unit="ct/kWh"
      :readonly="itemized"
      :model-value="parseFloat((flexibleTariff.configuration.surcharge * 100000).toFixed(4))"
      @update:model-value="updateConfiguration($event / 100000, 'configuration.surcharge')"
    >
      <template #help>
        Die Auswahl (Energy-Charts) kann für alle Stromanbieter ausgewählt werden, die die Börsenstrompreise in einem
        variablen/dynamischen Tarif an die Kunden weitergeben. Das Modul soll es ermöglichen, dass zu tagesaktuellen
        Strompreisen unter Berücksichtigung eines Aufschlags zu günstigen Zeiten automatisch geladen werden kann und
        somit die Preisschwankungen an der Börse optimal ausgenutzt werden.
      </template>
    </openwb-base-number-input>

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
      <template #help> Mehrwertsteuer in Prozent (z.B. 20%) </template>
    </openwb-base-number-input>
  </div>
</template>

<script>
import FlexibleTariffConfigMixin from "../FlexibleTariffConfigMixin.vue";

const GRID_FEE_ITEM = "Netzentgelt (Arbeitspreis)";
const DEFAULT_SURCHARGE_ITEMS = [
  "Stromsteuer",
  "KWKG-Umlage",
  "Umlage § 19 StromNEV",
  "Offshore-Netzumlage",
  "Konzessionsabgabe",
  GRID_FEE_ITEM,
  "Beschaffung und Vertrieb",
].map((name) => ({ name, price: 0 }));

export default {
  name: "FlexibleTariffEnergyCharts",
  mixins: [FlexibleTariffConfigMixin],
  computed: {
    itemized() {
      return (
        this.flexibleTariff.configuration.surcharge_itemized === true &&
        this.flexibleTariff.configuration.country === "DE-LU"
      );
    },
    surchargeItems() {
      const items = this.flexibleTariff.configuration.surcharge_items;
      return items?.length ? items : DEFAULT_SURCHARGE_ITEMS;
    },
    gridFee() {
      return this.$store.state.mqtt["openWB/optional/ep/grid_fee/provider"];
    },
    gridFeeIncluded() {
      return !!this.gridFee?.type && this.gridFee.configuration?.included_in_tariff !== false;
    },
    itemizedSum() {
      const sum = this.surchargeItems
        .filter((item) => !this.isGridFeeFromModule(item))
        .reduce((total, item) => total + item.price, 0);
      return parseFloat(sum.toFixed(8));
    },
  },
  watch: {
    itemizedSum(sum) {
      if (this.itemized) {
        this.updateConfiguration(sum, "configuration.surcharge");
      }
    },
  },
  methods: {
    isGridFeeFromModule(item) {
      return item.name === GRID_FEE_ITEM && !!this.gridFee?.type;
    },
    itemPrice(item) {
      return this.isGridFeeFromModule(item) ? (this.gridFee.configuration?.default_price ?? 0) : item.price;
    },
    updateItemized(itemized) {
      this.updateConfiguration(itemized, "configuration.surcharge_itemized");
      if (itemized && this.flexibleTariff.configuration.surcharge_items?.length) {
        this.updateConfiguration(this.itemizedSum, "configuration.surcharge");
      } else if (itemized) {
        // bisheriger Aufschlag bleibt, bis Einzelwerte eingetragen sind
        this.updateConfiguration(this.surchargeItems, "configuration.surcharge_items");
      }
    },
    updateItem(index, price) {
      const items = this.surchargeItems.map((item, i) => (i === index ? { ...item, price } : item));
      this.updateConfiguration(items, "configuration.surcharge_items");
    },
  },
};
</script>
