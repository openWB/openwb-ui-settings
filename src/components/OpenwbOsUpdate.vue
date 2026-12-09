<template>
  <openwb-base-card
    v-if="!prompt && legacyOs && state?.available === true"
    title="Betriebssystem aktualisieren"
    subtype="info"
  >
    <p>Die openWB kann auf das neue Betriebssystem aktualisiert werden. Die Einstellungen bleiben erhalten.</p>
    <openwb-base-click-button
      :disabled="!ready"
      @button-click="forceShow = true"
    >
      Aktualisierung vorbereiten
    </openwb-base-click-button>
  </openwb-base-card>
  <openwb-base-modal-dialog
    :show="showPrompt"
    title="Betriebssystem aktualisieren"
    subtype="info"
    :prevent-close="true"
    :buttons="[
      { text: 'Nein, später', event: 'later', subtype: 'secondary', disabled: pending },
      { text: 'Ja, im Hintergrund starten', event: 'start', subtype: 'success', disabled: pending },
    ]"
    @modal-result="choose"
  >
    <p>Möchtest du die Aktualisierung des Betriebssystems jetzt im Hintergrund starten?</p>
    <p>
      Deine Einstellungen bleiben erhalten. Bitte vorher alle Fahrzeuge abstecken und die openWB während der
      Aktualisierung eingeschaltet lassen. Die openWB startet automatisch neu. Die Weboberfläche ist dabei vorübergehend
      nicht erreichbar.
    </p>
    <p>Die Auswahl zu freiwilligen Update-Rückmeldungen wird übernommen – auch wenn du diese abgelehnt hast.</p>
    <p
      v-if="pending"
      role="status"
    >
      Auswahl wird auf der openWB übernommen …
    </p>
    <p
      v-if="error || state?.state === 'failed'"
      role="alert"
      class="text-danger"
    >
      {{ error || "Die Aktualisierung konnte nicht abgeschlossen werden. Bitte erneut versuchen." }}
    </p>
  </openwb-base-modal-dialog>
</template>

<script>
import ComponentState from "./mixins/ComponentState.vue";

const TOPIC = "openWB/system/os_update";

export default {
  name: "OpenwbOsUpdate",
  mixins: [ComponentState],
  inject: ["updateFeedbackState"],
  props: {
    prompt: { type: Boolean, default: false },
  },
  emits: ["sendCommand"],
  data() {
    return {
      mqttTopics: [
        { topic: TOPIC, writeable: false },
        { topic: "openWB/system/update_feedback", writeable: false },
        { topic: "openWB/system/os_version", writeable: false },
        { topic: "openWB/system/security/access/SystemConfiguration", writeable: false },
        { topic: "openWB/system/security/access_allowed", writeable: false },
        { topic: "openWB/system/boot_done", writeable: false },
        { topic: "openWB/system/update_in_progress", writeable: false },
      ],
      pending: false,
      forceShow: false,
      error: "",
      timeout: null,
    };
  },
  computed: {
    state() {
      return this.$store.state.mqtt[TOPIC];
    },
    legacyOs() {
      return /(?:^|\D)11(?:\D|$)|\bbullseye\b/i.test(String(this.$store.state.mqtt["openWB/system/os_version"] || ""));
    },
    ready() {
      const mqtt = this.$store.state.mqtt;
      return (
        this.$root.connected === true &&
        this.legacyOs &&
        mqtt["openWB/system/security/access_allowed"] === true &&
        mqtt["openWB/system/security/access/SystemConfiguration"] === true &&
        mqtt["openWB/system/boot_done"] === true &&
        mqtt["openWB/system/update_in_progress"] === false &&
        typeof mqtt["openWB/system/update_feedback"] === "boolean" &&
        !this.updateFeedbackState.waiting &&
        this.updateFeedbackState.expectedValue === undefined &&
        this.state?.available === true &&
        this.$store.state.local.modalBlockerVisible !== true
      );
    },
    showPrompt() {
      return (
        this.ready &&
        (this.forceShow || (this.prompt && !this.state.dismissed && !["queued", "running"].includes(this.state.state)))
      );
    },
  },
  watch: {
    state(value) {
      if (!value) return;
      if (value.dismissed || ["queued", "running"].includes(value.state)) this.forceShow = false;
      if (this.pending) {
        clearTimeout(this.timeout);
        this.pending = false;
      }
    },
  },
  beforeUnmount() {
    clearTimeout(this.timeout);
  },
  methods: {
    choose(action) {
      if (!["start", "later"].includes(action) || !this.ready || this.pending) return;
      this.error = "";
      this.pending = true;
      this.timeout = setTimeout(() => {
        this.pending = false;
        this.error = "Die Auswahl wurde noch nicht bestätigt. Bitte die Verbindung prüfen und erneut versuchen.";
      }, 10000);
      try {
        this.$emit("sendCommand", { command: "systemOsUpdate", data: { action } });
      } catch {
        clearTimeout(this.timeout);
        this.pending = false;
        this.error = "Die Auswahl konnte nicht übertragen werden. Bitte erneut versuchen.";
      }
    },
  },
};
</script>
