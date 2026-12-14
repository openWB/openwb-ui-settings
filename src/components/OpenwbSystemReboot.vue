<template>
  <button
    type="button"
    class="btn"
    :class="
      menuItem
        ? 'dropdown-item d-flex align-items-center'
        : compact
          ? 'btn-outline-warning btn-sm'
          : 'btn-warning btn-block'
    "
    title="Neustart"
    aria-label="Neustart"
    @click="showDialog = true"
  >
    <span v-if="!compact">Neustart </span>
    <span
      v-if="menuItem"
      class="bg-warning text-dark rounded d-inline-flex align-items-center justify-content-center p-2 mr-2 order-first"
    >
      <font-awesome-icon :icon="['fas', 'undo']" />
    </span>
    <font-awesome-icon
      v-else
      :icon="['fas', 'undo']"
    />
  </button>
  <openwb-base-modal-dialog
    :show="showDialog"
    title="Neustart"
    subtype="warning"
    :buttons="[
      { text: 'Abbrechen', event: 'close' },
      { text: 'Neustart', event: 'confirm', subtype: 'warning' },
    ]"
    @modal-result="handleResult"
  >
    <p>Angeschlossene Fahrzeuge müssen vor der Aktion abgesteckt werden.</p>
    <p>Die openWB wirklich neu starten?</p>
    <p>
      Ein Neustart löscht wichtige Protokolle, die bei der Fehlersuche helfen können. Tipp: Erstelle stattdessen zuerst
      einen
      <router-link
        to="/System/Support"
        @click="showDialog = false"
      >
        Systembericht
      </router-link>
      – das hilft oft mehr und bewahrt alle relevanten Logs.
    </p>
  </openwb-base-modal-dialog>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import { faUndo as fasUndo } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

library.add(fasUndo);

export default {
  name: "OpenwbSystemReboot",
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
        this.$emit("sendCommand", { command: "systemReboot", data: {} });
      }
    },
  },
};
</script>
