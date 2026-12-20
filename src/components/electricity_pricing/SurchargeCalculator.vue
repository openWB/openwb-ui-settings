<template>
  <div class="surcharge-calculator">
    <openwb-base-setting-element>
      <template #title> Hilfsrechner </template>
      <openwb-base-click-button
        class="btn-secondary btn-sm w-auto px-4"
        @button-clicked="open = !open"
      >
        {{ open ? "Ausblenden" : "Einblenden" }}
      </openwb-base-click-button>
    </openwb-base-setting-element>
    <div v-if="open">
      <openwb-base-alert subtype="info">
        Die Zeilen des Preisblatts netto eintragen, die Summe ist der Aufschlag. Das Ergebnis ist nur ein Vorschlag. Du
        kannst den Aufschlag danach übernehmen oder oben direkt einen eigenen Wert eintragen.
      </openwb-base-alert>
      <openwb-base-number-input
        v-for="item in items"
        :key="item.name"
        v-model="item.ct"
        :title="item.name"
        unit="ct/kWh"
        :min="0"
        step="any"
        :precision="3"
      >
        <template
          v-if="item.name === GRID_FEE_ITEM"
          #help
        >
          Nur eintragen, wenn bei den Netzentgelten „Netzentgelt im Strompreis enthalten: Ja“ eingestellt ist oder keine
          Netzentgelte konfiguriert sind.
        </template>
      </openwb-base-number-input>
      <openwb-base-alert subtype="success">
        Ergebnis: <strong>{{ resultText }}</strong>
      </openwb-base-alert>
      <div class="row justify-content-center w-100 mx-0">
        <div class="col-md-4 d-flex py-1 justify-content-center">
          <openwb-base-click-button
            class="btn-success"
            @click="apply"
          >
            Aufschlag übernehmen
          </openwb-base-click-button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
const GRID_FEE_ITEM = "Netzentgelt (Arbeitspreis)";
const ITEM_NAMES = [
  "Stromsteuer",
  "KWKG-Umlage",
  "Umlage § 19 StromNEV",
  "Offshore-Netzumlage",
  "Konzessionsabgabe",
  GRID_FEE_ITEM,
  "Beschaffung und Vertrieb",
];

export default {
  name: "OpenwbSurchargeCalculator",
  props: {
    // gespeicherte Zeilen [{ name, price }], Preise in €/Wh
    savedItems: { type: Array, default: undefined },
  },
  emits: ["apply"],
  data() {
    return {
      GRID_FEE_ITEM,
      open: false,
      // Eingaben in ct/kWh, vorbelegt mit den gespeicherten Zeilen
      items: ITEM_NAMES.map((name) => {
        const price = (this.savedItems || []).find((item) => item.name === name)?.price ?? 0;
        return { name, ct: parseFloat((price * 100000).toFixed(4)) };
      }),
    };
  },
  computed: {
    // Summe in ct/kWh
    result() {
      return parseFloat(this.items.reduce((sum, item) => sum + (item.ct || 0), 0).toFixed(4));
    },
    resultText() {
      return `${this.result.toFixed(3)} ct/kWh`;
    },
  },
  methods: {
    apply() {
      const items = this.items.map((item) => ({ name: item.name, price: (item.ct || 0) / 100000 }));
      this.$emit("apply", this.result / 100000, items);
      this.open = false;
    },
  },
};
</script>
