<template>
  <div class="grid-fee-fixed-hours">
    <openwb-base-alert subtype="info">
      Konfiguriert zeitabhängige Netzentgelte, z. B. Hoch- und Niedertarif (HT/NT) oder §14a EnWG Modul 3. Trage als
      Standardpreis das Netzentgelt ein, das außerhalb aller Tarife gilt (z. B. NT), und lege darunter einen Tarif (z.
      B. HT) mit Preis, Wochentagen und Uhrzeiten an.
    </openwb-base-alert>
    <openwb-base-button-group-input
      v-if="!itemizedSurcharge"
      title="Netzentgelt im Strompreis enthalten"
      :buttons="[
        { buttonValue: true, text: 'Ja' },
        { buttonValue: false, text: 'Nein' },
      ]"
      :model-value="value.configuration.included_in_tariff ?? true"
      @update:model-value="updateConfiguration($event, 'configuration.included_in_tariff')"
    >
      <template #help>
        <ul class="mb-0">
          <li>
            <strong>Ja:</strong> Der Strompreis enthält bereits ein Netzentgelt in Höhe des Standardpreises.
            Aufgeschlagen wird nur die Abweichung davon (z.B. HT/NT).
          </li>
          <li><strong>Nein:</strong> Die Netzentgelte werden vollständig zum Strompreis addiert.</li>
        </ul>
        Wirkt erst mit einem Stromtarif. Ohne Stromtarif werden die Netzentgelte allein als Strompreis verwendet.
      </template>
    </openwb-base-button-group-input>
    <openwb-base-number-input
      title="Standardpreis"
      :step="0.001"
      :precision="3"
      required
      unit="ct/kWh"
      :model-value="parseFloat((value.configuration.default_price * 100000).toFixed(4))"
      @update:model-value="value.configuration.default_price = $event / 100000"
    >
      <template #help> Gilt immer, wenn kein Tarif aktiv ist, z. B. der Niedertarif (NT). </template>
    </openwb-base-number-input>
    <hr />
    <openwb-base-heading>
      Tarife
      <template #actions>
        <openwb-base-avatar
          class="bg-success clickable"
          @click.stop="addTariff"
        >
          <font-awesome-icon :icon="['fas', 'plus']" />
        </openwb-base-avatar>
      </template>
    </openwb-base-heading>
    <openwb-base-alert
      v-if="value.configuration.tariffs.length === 0"
      subtype="info"
    >
      Es wurde noch kein Tarif konfiguriert. Klicke auf das Plus-Symbol, um einen neuen Tarif hinzuzufügen.<br />
      Tarife ermöglichen es, Preise für unterschiedliche Zeiten zu definieren.
    </openwb-base-alert>
    <fixed-tariff
      v-for="(tariff, index) in value.configuration.tariffs"
      :key="index"
      :model-value="tariff"
      @update:model-value="value.configuration.tariffs[index] = $event"
      @delete="removeTariff(index)"
    />
  </div>
</template>

<script>
import GridFeeConfigMixin from "../GridFeeConfigMixin.vue";
import FixedTariff from "./FixedTariff.vue";

import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import { library } from "@fortawesome/fontawesome-svg-core";
import { faPlus as fasPlus, faTrash as fasTrash } from "@fortawesome/free-solid-svg-icons";
library.add(fasPlus);
library.add(fasTrash);

export default {
  name: "GridFeeFixedHours",
  components: {
    FontAwesomeIcon,
    FixedTariff,
  },
  mixins: [GridFeeConfigMixin],
  computed: {
    itemizedSurcharge() {
      const tariff = this.$store.state.mqtt["openWB/optional/ep/flexible_tariff/provider"];
      return tariff?.configuration?.surcharge_itemized === true && tariff.configuration.country === "DE-LU";
    },
    value: {
      get() {
        return this.gridFee;
      },
      set(newValue) {
        console.log("set", newValue);
        this.updateConfiguration(newValue);
      },
    },
  },
  watch: {
    itemizedSurcharge: {
      // Bei Einzelwerten enthält der Aufschlag kein Netzentgelt.
      handler(itemized) {
        if (itemized && this.value.configuration.included_in_tariff !== false) {
          this.updateConfiguration(false, "configuration.included_in_tariff");
        }
      },
      immediate: true,
    },
  },
  methods: {
    addTariff() {
      this.value.configuration.tariffs.push({
        name: "Neuer Tarif",
        price: 0,
        active_times: {
          dates: [],
          weekdays: [],
          times: [["", ""]],
        },
      });
    },
    removeTariff(index) {
      this.value.configuration.tariffs.splice(index, 1);
    },
  },
};
</script>

<style scoped>
.tariffs {
  margin-top: 20px;
}
.tariff {
  border: 1px solid #ccc;
  padding: 10px;
  margin-bottom: 10px;
}
.time-range {
  display: flex;
  align-items: center;
}
.time-range button {
  margin-left: 10px;
}
</style>
