<template>
  <button
    type="button"
    class="btn"
    :class="
      menuItem
        ? 'dropdown-item d-flex align-items-center'
        : compact
          ? 'btn-outline-danger btn-sm'
          : 'btn-danger btn-block'
    "
    title="Ausschalten"
    aria-label="Ausschalten"
    @click="showDialog = true"
  >
    <span v-if="!compact">Ausschalten </span>
    <span
      v-if="menuItem"
      class="bg-danger text-white rounded d-inline-flex align-items-center justify-content-center p-2 mr-2 order-first"
    >
      <font-awesome-icon :icon="['fas', 'power-off']" />
    </span>
    <font-awesome-icon
      v-else
      :icon="['fas', 'power-off']"
    />
  </button>
  <openwb-base-modal-dialog
    :show="showDialog"
    title="Ausschalten"
    subtype="danger"
    :buttons="[
      { text: 'Abbrechen', event: 'close' },
      { text: 'Ausschalten', event: 'confirm', subtype: 'danger' },
    ]"
    @modal-result="handleResult"
  >
    <p>Angeschlossene Fahrzeuge müssen vor der Aktion abgesteckt werden.</p>
    <p>Die openWB wirklich ausschalten?</p>
    <p>
      Wenn die Ladestation ausgeschaltet wird, muss sie komplett spannungsfrei geschaltet werden. Erst beim erneuten
      Zuschalten der Spannung fährt das System wieder hoch.
    </p>
  </openwb-base-modal-dialog>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import { faPowerOff as fasPowerOff } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

library.add(fasPowerOff);

export default {
  name: "OpenwbSystemShutdown",
  components: { FontAwesomeIcon },
  props: {
    menuItem: { type: Boolean, default: false },
    compact: { type: Boolean, default: false },
  },
  emits: ["sendCommand"],
  data() {
    return { showDialog: false };
  },
  methods: {
    handleResult(result) {
      this.showDialog = false;
      if (result === "confirm") {
        this.$emit("sendCommand", { command: "systemShutdown", data: {} });
      }
    },
  },
};
</script>
