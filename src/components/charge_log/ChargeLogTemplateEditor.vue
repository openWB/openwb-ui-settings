<template>
  <div class="charge-log-template-editor">
    <openwb-base-setting-element>
      <template #title> Vorlagen verwalten </template>
      <openwb-base-click-button
        v-if="template"
        class="btn-secondary btn-sm w-auto px-4 mr-2"
        @button-clicked="edit(template, false)"
      >
        Bearbeiten
      </openwb-base-click-button>
      <openwb-base-click-button
        class="btn-secondary btn-sm w-auto px-4 mt-0"
        @button-clicked="edit({ name: '', vehicles: [], columns: defaultColumns, price: null }, true)"
      >
        Neue Vorlage
      </openwb-base-click-button>
    </openwb-base-setting-element>
    <div v-if="open">
      <openwb-base-text-input
        v-model="name"
        title="Name"
        maxlength="30"
      />
      <charge-log-checkbox-list
        v-model="vehicles"
        title="Fahrzeuge"
        :options="vehicleOptions"
      >
        <template #help> Ohne Auswahl werden alle Fahrzeuge ausgegeben. </template>
      </charge-log-checkbox-list>
      <openwb-base-number-input
        v-model="price"
        title="Preis pro kWh"
        unit="ct/kWh"
        :min="0"
        :step="0.01"
      >
        <template #help>
          Optional: fest vereinbarter Preis, z. B. mit dem Arbeitgeber. Ohne Angabe werden die von openWB berechneten
          Kosten ausgegeben.
        </template>
      </openwb-base-number-input>
      <charge-log-checkbox-list
        v-model="columns"
        title="Datenfelder"
        :options="columnOptions"
      />
      <div class="row justify-content-center w-100 mx-0">
        <div class="col-md-4 d-flex py-1 justify-content-center">
          <openwb-base-click-button
            class="btn-success"
            :disabled="!name?.trim() || columns.length === 0"
            @button-clicked="save"
          >
            Vorlage speichern
          </openwb-base-click-button>
        </div>
        <div class="col-md-4 d-flex py-1 justify-content-center">
          <openwb-base-click-button
            class="btn-secondary"
            @button-clicked="open = false"
          >
            Abbrechen
          </openwb-base-click-button>
        </div>
        <div
          v-if="!isNew"
          class="col-md-4 d-flex py-1 justify-content-center"
        >
          <openwb-base-click-button
            class="btn-danger"
            @button-clicked="showDeleteModal = true"
          >
            Vorlage löschen
          </openwb-base-click-button>
        </div>
      </div>
    </div>
    <openwb-base-modal-dialog
      :show="showDeleteModal"
      title="Vorlage löschen"
      subtype="danger"
      :buttons="[{ text: 'Löschen', event: 'delete', subtype: 'danger' }]"
      @modal-result="handleDeleteModal($event)"
    >
      Willst du die Vorlage "{{ template?.name }}" wirklich löschen?
    </openwb-base-modal-dialog>
  </div>
</template>

<script>
import ChargeLogCheckboxList from "./ChargeLogCheckboxList.vue";

export default {
  name: "ChargeLogTemplateEditor",
  components: { ChargeLogCheckboxList },
  props: {
    // selected template, undefined for the standard
    template: { type: Object, default: undefined },
    defaultColumns: { type: Array, required: true },
    vehicleOptions: { type: Array, required: true },
    columnOptions: { type: Array, required: true },
  },
  emits: ["save", "delete"],
  data() {
    return {
      open: false,
      isNew: false,
      showDeleteModal: false,
      name: "",
      vehicles: [],
      columns: [],
      price: undefined, // ct/kWh
    };
  },
  watch: {
    template() {
      this.open = false;
    },
  },
  methods: {
    edit({ name, vehicles, columns, price }, isNew) {
      this.name = name;
      this.vehicles = [...vehicles];
      this.columns = [...columns];
      this.price = price == null ? undefined : parseFloat((price * 100000).toFixed(2));
      this.isNew = isNew;
      this.open = true;
    },
    save() {
      const template = {
        name: this.name.trim(),
        vehicles: this.vehicles,
        columns: this.columns,
        price: this.price == null ? null : parseFloat((this.price / 100000).toFixed(7)),
      };
      this.$emit("save", template, this.isNew);
      this.open = false;
    },
    handleDeleteModal(event) {
      this.showDeleteModal = false;
      if (event === "delete") {
        this.$emit("delete");
      }
    },
  },
};
</script>
