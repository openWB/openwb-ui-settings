<template>
  <openwb-base-alert
    v-if="lastUpdateFailure"
    :subtype="lastUpdateFailure.type"
    role="alert"
  >
    <strong>Letzte OS-Update-Meldung:</strong> {{ lastUpdateFailure.message }}
    <br />
    Fragen oder Probleme?
    <a
      href="https://github.com/openWB/core/discussions/4451"
      target="_blank"
      rel="noopener noreferrer"
      >In der openWB-Diskussion melden</a
    >.
  </openwb-base-alert>
  <openwb-base-card
    v-if="!prompt && legacyOs && state?.available === true"
    title="Betriebssystem aktualisieren"
    subtype="info"
  >
    <p>Die openWB kann auf das neue Betriebssystem aktualisiert werden. Die Einstellungen bleiben erhalten.</p>
    <div class="row">
      <div class="col-12 col-sm-auto">
        <openwb-base-click-button
          class="btn-primary"
          :disabled="!ready"
          @button-clicked="forceShow = true"
        >
          Aktualisierung vorbereiten
        </openwb-base-click-button>
      </div>
    </div>
    <p
      v-if="storageBelowGuide"
      class="text-warning mt-2"
      role="status"
    >
      Aktuell {{ freeStorageLabel }} frei, unter dem Richtwert von rund 4,8 GB.
    </p>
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
    <p>
      Plane rund <strong>4,8 GB freien Speicher</strong> auf der Systempartition ein. Eine SD-Karte mit mindestens 16 GB
      wird empfohlen. Der genaue Bedarf wird beim Start für das jeweilige Image geprüft.
    </p>
    <p
      v-if="freeStorageLabel"
      :class="{ 'text-warning': storageBelowGuide }"
    >
      Aktuell frei: <strong>{{ freeStorageLabel }}</strong>.
    </p>
    <p>
      Fragen oder Probleme?
      <a
        href="https://github.com/openWB/core/discussions/4451"
        target="_blank"
        rel="noopener noreferrer"
        >In der openWB-Diskussion melden</a
      >.
    </p>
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
const MESSAGE_TOPIC = "openWB/system/messages/+";
// Advisory only. The updater calculates the exact reserve from the signed manifest.
const STORAGE_GUIDE_BYTES = 4_800_000_000;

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
        { topic: MESSAGE_TOPIC, writeable: false },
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
    lastUpdateFailure() {
      if (this.prompt) return null;
      const current = Object.entries(this.getWildcardTopics(MESSAGE_TOPIC))
        .filter(
          ([topic, message]) =>
            /^openWB\/system\/messages\/[0-9]{1,16}$/.test(topic) &&
            message?.source === "command" &&
            typeof message.os_update_event === "string" &&
            typeof message.message === "string",
        )
        .sort(([a], [b]) => Number(b.split("/").at(-1)) - Number(a.split("/").at(-1)))[0]?.[1];
      return current && ["danger", "warning"].includes(current.type) ? current : null;
    },
    freeStorageBytes() {
      const bytes = this.state?.storage_free_bytes;
      return Number.isSafeInteger(bytes) && bytes >= 0 ? bytes : null;
    },
    freeStorageLabel() {
      if (this.freeStorageBytes === null) return "";
      return new Intl.NumberFormat("de-DE", { maximumFractionDigits: 2 }).format(this.freeStorageBytes / 1e9) + " GB";
    },
    storageBelowGuide() {
      return this.freeStorageBytes !== null && this.freeStorageBytes < STORAGE_GUIDE_BYTES;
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
