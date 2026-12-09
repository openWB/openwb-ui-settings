<template>
  <div class="system">
    <openwb-base-modal-dialog
      :show="pendingDowngrade !== null"
      title="Downgrade und Werksreset bestätigen"
      subtype="danger"
      :buttons="[
        {
          text: 'Downgrade und zurücksetzen',
          event: 'downgrade',
          subtype: 'danger',
          disabled: !resetAcknowledged,
        },
      ]"
      @modal-result="confirmDowngrade"
    >
      <div v-if="pendingDowngrade">
        <p>Ziel: {{ pendingDowngrade.branch }} / {{ pendingDowngrade.tag }}</p>
        <p>
          Commit: <code>{{ pendingDowngrade.target_commit }}</code>
        </p>
      </div>
      <p>
        Dieser Softwarestand ist älter oder nicht neuer als der installierte Stand. Der Wechsel ist nur mit einem
        Werksreset möglich. Der Werksreset löscht lokale Einstellungen, Benutzer, Geräte, Ladepunkte, Fahrzeuge,
        Ladeprotokolle und Auswertungen. Eine eingerichtete openWB-Cloud-Verbindung und bestehende Partnerfreigaben
        bleiben erhalten.
      </p>
      <p>
        Bitte vorher eine Sicherung erstellen und herunterladen. Der Vorgang benötigt mehrere Neustarts. Die
        Wiederherstellung eines vollständigen Backups mit damaliger Software und Daten bleibt unabhängig davon möglich.
      </p>
      <openwb-base-checkbox-input
        v-model="resetAcknowledged"
        title="Ich bestätige den Werksreset und den Verlust meiner Einstellungen und historischen Daten."
      />
    </openwb-base-modal-dialog>
    <openwb-base-alert
      v-if="!installAssistantActive"
      subtype="danger"
    >
      <h2>Achtung!</h2>
      <p>
        Vor allen Aktionen auf dieser Seite ist sicherzustellen, dass kein Ladevorgang aktiv ist! Zur Sicherheit bitte
        zusätzlich alle Fahrzeuge von der Ladestation / den Ladestationen abstecken!
      </p>
      <openwb-base-button-group-input
        v-model="warningAcknowledged"
        title="Ich habe die Warnung verstanden"
        :buttons="[
          {
            buttonValue: false,
            text: 'Nein',
            class: 'btn-outline-danger',
          },
          {
            buttonValue: true,
            text: 'Ja',
            class: 'btn-outline-success',
          },
        ]"
      />
    </openwb-base-alert>

    <div v-if="warningAcknowledged || installAssistantActive">
      <openwb-base-card
        title="System Information"
        subtype="info"
        :collapsible="true"
        :collapsed="true && !installAssistantActive"
      >
        <form name="systemInfoForm">
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/serial_number']"
            title="Seriennummer"
            readonly
          >
            <template #prepend>
              <font-awesome-icon :icon="['fas', 'hashtag']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/ip_address']"
            title="IP-Adresse"
            subtype="host"
            readonly
          />
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/mac_address']"
            title="MAC-Adresse"
            readonly
          />
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/hostname']"
            title="Hostname"
            subtype="host"
            required
            readonly
          />
          <!-- <openwb-base-submit-buttons
            form-name="systemInfoForm"
            :hide-defaults="true"
            :hide-reset="true"
            save-label="Hostnamen ändern"
            @save="$emit('save', ['openWB/system/hostname'])"
          /> -->
        </form>
      </openwb-base-card>
      <openwb-base-card
        title="Versions-Informationen / Aktualisierung"
        subtype="success"
        :collapsible="true"
        :collapsed="!installAssistantActive"
      >
        <form name="versionInfoForm">
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/current_branch']"
            title="Entwicklungszweig"
            readonly
          >
            <template #prepend>
              <font-awesome-icon :icon="['fas', 'code-branch']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/version']"
            title="Bezeichnung"
            readonly
          >
            <template #prepend>
              <font-awesome-icon :icon="['fas', 'tag']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/current_commit']"
            title="installierte Version"
            readonly
            :class="updateAvailable ? 'text-danger' : 'text-success'"
          >
            <template #prepend>
              <font-awesome-icon :icon="['fas', 'code-commit']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/current_branch_commit']"
            title="aktuellste Version"
            readonly
          >
            <template #prepend>
              <font-awesome-icon :icon="['fab', 'github']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/python_runtime_version']"
            title="Python Runtime Version"
            readonly
          >
            <template #prepend>
              <font-awesome-icon :icon="['fab', 'python']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-text-input
            v-model="$store.state.mqtt['openWB/system/os_version']"
            title="OS Version"
            readonly
          >
            <template #prepend>
              <font-awesome-icon :icon="['fas', 'desktop']" />
            </template>
          </openwb-base-text-input>
          <openwb-base-card
            v-if="updateAvailable"
            title="Änderungen"
            subtype="info"
            :collapsible="true"
            :collapsed="true"
          >
            <ul class="missing-commits">
              <li
                v-for="(commit, key) in $store.state.mqtt['openWB/system/current_missing_commits']"
                :key="key"
              >
                {{ commit }}
              </li>
            </ul>
          </openwb-base-card>
          <openwb-base-alert
            v-if="!installAssistantActive"
            subtype="danger"
          >
            Nach einem Update wird die Ladestation direkt neu gestartet! Es werden alle eventuell vorhandenen lokalen
            Änderungen am Programmcode mit dem Update verworfen!
          </openwb-base-alert>
          <openwb-base-alert subtype="info">
            Ein Update führt niemals einen Werksreset aus. Zeigt das Update-Ziel auf einen älteren Stand, wird das
            Update abgelehnt. „Downgrade und zurücksetzen“ ist eine separate Aktion unter Entwicklungszweig.
          </openwb-base-alert>
          <openwb-base-alert
            v-if="$store.state.mqtt['openWB/system/current_branch'] != 'Release' && !installAssistantActive"
            subtype="danger"
          >
            Du bist nicht auf dem für den normalen Gebrauch empfohlenen Entwicklungszweig "Release". Wir empfehlen, auf
            diesen Zweig zu wechseln, sobald dort eine neue Version verfügbar ist.<br />
            Bevor ein Update angestoßen wird, sollte immer eine Sicherung erstellt und heruntergeladen werden! Ein
            Rückwechsel auf einen älteren Softwarestand ist nur mit Werksreset möglich. Dabei werden auch Ladeprotokolle
            und Auswertungen gelöscht.
          </openwb-base-alert>
          <div class="row justify-content-center">
            <div class="col-md-4 d-flex py-1 justify-content-center">
              <openwb-base-click-button
                :class="updateAvailable ? 'btn-success clickable' : 'btn-outline-success'"
                :disabled="!updateAvailable"
                @button-clicked="systemUpdate()"
              >
                Update
                <font-awesome-icon :icon="['fas', 'arrow-alt-circle-up']" />
              </openwb-base-click-button>
            </div>
          </div>
          <div
            v-if="
              $store.state.mqtt['openWB/general/extern'] != true &&
              !installAssistantActive &&
              Object.keys(externalChargePoints).length > 0
            "
          >
            <hr />
            <openwb-base-heading>Automatisches Update von Secondary openWBs</openwb-base-heading>
            <openwb-base-alert subtype="info">
              Die automatische Aktualisierung für Secondary openWBs ist nur verfügbar, wenn sich die Primary openWB auf
              dem Entwicklungszweig "Release" befindet. Das Update wird nur auf Secondary openWBs durchgeführt, welche
              sich ebenfalls auf dem Entwicklungszweig "Release" befinden. Ist die dort installierte Release-Version zu
              alt, muss ein einmaliges Update auf die aktuelle Version manuell auf der betroffenen openWB durchgeführt
              werden.
            </openwb-base-alert>
            <div v-if="$store.state.mqtt['openWB/system/current_branch'] == 'Release'">
              <openwb-base-button-group-input
                title="Secondary openWBs automatisch mit der Primary updaten"
                :buttons="[
                  {
                    buttonValue: false,
                    text: 'Nein',
                    class: 'btn-outline-danger',
                  },
                  {
                    buttonValue: true,
                    text: 'Ja',
                    class: 'btn-outline-success',
                  },
                ]"
                :model-value="$store.state.mqtt['openWB/system/secondary_auto_update']"
                @update:model-value="updateState('openWB/system/secondary_auto_update', $event)"
              >
                <template #help>
                  Diese Option ist nur auf dem Entwicklungszweig "Release" verfügbar. Ist diese Option aktiviert, dann
                  werden Secondary openWBs, welche sich ebenfalls auf dem Entwicklungszweig "Release" befinden
                  gleichzeitig mit der Primary openWB aktualisiert.
                </template>
              </openwb-base-button-group-input>
            </div>
            <table class="table table-striped">
              <thead>
                <tr>
                  <th>Secondary</th>
                  <th>Software-Status</th>
                  <th>IP-Adresse</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="externalChargePoint in externalChargePoints"
                  :key="externalChargePoint.id"
                >
                  <td>{{ externalChargePoint.name }}</td>
                  <td>
                    {{
                      $store.state.mqtt["openWB/chargepoint/" + externalChargePoint.id + "/get/current_branch"] ===
                      undefined
                        ? "Version zu alt oder openWB ist nicht erreichbar. Bitte manuell updaten bzw. prüfen."
                        : $store.state.mqtt["openWB/chargepoint/" + externalChargePoint.id + "/get/current_branch"] !=
                            "Release"
                          ? "Secondary ist nicht auf dem Release-Zweig. Bitte manuell updaten."
                          : $store.state.mqtt["openWB/chargepoint/" + externalChargePoint.id + "/get/current_branch"] +
                            " " +
                            $store.state.mqtt["openWB/chargepoint/" + externalChargePoint.id + "/get/version"]
                    }}
                  </td>
                  <td>{{ externalChargePoint.configuration.ip_address }}</td>
                </tr>
              </tbody>
            </table>
            <div v-if="$store.state.mqtt['openWB/system/current_branch'] == 'Release'">
              <openwb-base-submit-buttons
                form-name="versionInfoForm"
                :hide-defaults="true"
                @save="$emit('save', ['openWB/system/secondary_auto_update'])"
                @reset="$emit('reset')"
              />
            </div>
          </div>
        </form>
      </openwb-base-card>
      <form
        v-if="!installAssistantActive"
        name="powerForm"
      >
        <openwb-base-card
          title="Betrieb"
          :collapsible="true"
          :collapsed="true"
        >
          <openwb-base-alert subtype="danger">
            Wenn die Ladestation ausgeschaltet wird, muss sie komplett spannungsfrei geschaltet werden. Erst beim
            erneuten Zuschalten der Spannung fährt das System wieder hoch.
          </openwb-base-alert>
          <openwb-base-alert subtype="info">
            Ein Neustart löscht wichtige Protokolle, die bei der Fehlersuche helfen können. <br />Tipp: Erstelle
            stattdessen zuerst einen <router-link to="/System/Support"> Systembericht </router-link> – das hilft oft
            mehr und bewahrt alle relevanten Logs.
          </openwb-base-alert>
          <template #footer>
            <div class="row justify-content-center">
              <div class="col-md-4 d-flex py-1 justify-content-center">
                <openwb-base-click-button
                  class="btn-warning"
                  @button-clicked="systemReboot()"
                >
                  Neustart
                  <font-awesome-icon :icon="['fas', 'undo']" />
                </openwb-base-click-button>
              </div>
              <div class="col-md-4 d-flex py-1 justify-content-center">
                <openwb-base-click-button
                  class="btn-danger"
                  @button-clicked="systemShutdown()"
                >
                  Ausschalten
                  <font-awesome-icon :icon="['fas', 'power-off']" />
                </openwb-base-click-button>
              </div>
            </div>
          </template>
        </openwb-base-card>
      </form>
      <form
        v-if="!installAssistantActive"
        name="releaseChangeForm"
      >
        <openwb-base-card
          title="Entwicklungszweig"
          subtype="danger"
          :collapsible="true"
          :collapsed="true"
        >
          <openwb-base-alert subtype="danger">
            Nach einem Wechsel wird die Ladestation direkt neu gestartet! Es werden alle lokalen Änderungen mit dem
            Wechsel verworfen!
          </openwb-base-alert>
          <openwb-base-alert subtype="warning">
            Vor einem Versionswechsel sollte immer eine Sicherung erstellt und heruntergeladen werden! Ein neuerer
            Commit kann auch auf einem anderen Entwicklungszweig ohne Reset installiert werden. Ein älterer Stand kann
            nur zusammen mit einem ausdrücklich bestätigten Werksreset installiert werden. Dabei werden auch
            Ladeprotokolle und Auswertungen gelöscht. Als Indiz für die Richtung des Wechsels gilt der
            Commit-Zeitstempel. Verschiedene Commits mit gleichem Zeitstempel benötigen ebenfalls einen Reset.<br />
            Für den normalen Betrieb wird der Zweig "Release" empfohlen. Der Softwarestand wurde ausgiebig getestet,
            sodass ein Fehlverhalten relativ unwahrscheinlich ist.<br />
            Der "Beta" Zweig beinhaltet Vorabversionen, bei denen die Entwicklung soweit abgeschlossen ist. Die
            enthaltenen Anpassungen wurden rudimentär getestet, können aber durchaus noch Fehler enthalten.<br />
            Die aktuelle Softwareentwicklung findet im Zweig "master" statt. Die enthaltenen Anpassungen sind teilweise
            noch nicht getestet und enthalten potentiell Fehler.<br />
            Einträge, die mit "feature" beginnen, sind experimentelle Entwicklungszweige, die nicht für den allgemeinen
            Gebrauch gedacht sind.
          </openwb-base-alert>
          <openwb-base-select-input
            v-model="targetBranch"
            title="Entwicklungszweig"
            :groups="branchGroups"
          >
            <template #prefix>
              <font-awesome-icon :icon="['fas', 'code-branch']" />
            </template>
          </openwb-base-select-input>
          <openwb-base-alert
            v-for="branch in unavailableBranches"
            :key="branch"
            subtype="warning"
          >
            {{ branch }} ist nicht verfügbar: Es wurde kein passender Tag gefunden.
          </openwb-base-alert>
          <openwb-base-alert
            v-if="selectedVersionNeedsReset && !canDowngrade"
            subtype="warning"
          >
            Für den Downgrade mit Werksreset ist die Berechtigung für die Datenverwaltung erforderlich.
          </openwb-base-alert>
          <openwb-base-alert
            v-else-if="selectedVersionNeedsReset"
            subtype="danger"
          >
            Dieser Wechsel benötigt einen Werksreset. Einstellungen, Ladeprotokolle und Auswertungen werden gelöscht.
          </openwb-base-alert>
          <openwb-base-alert
            v-else-if="!selectedBranchUnavailable && !selectedVersionMetadata"
            subtype="warning"
          >
            Für dieses Ziel fehlen die Commit-Informationen. Bitte die Versionsliste aktualisieren.
          </openwb-base-alert>
          <openwb-base-select-input
            v-model="selectedTag"
            title="Tag"
            :options="branchTagOptions"
            :disabled="selectedBranchUnavailable"
          >
            <template #prefix>
              <font-awesome-icon :icon="['fas', 'tag']" />
            </template>
          </openwb-base-select-input>
          <template #footer>
            <div class="row justify-content-center">
              <div class="col-md-4 d-flex py-1 justify-content-center">
                <openwb-base-click-button
                  :class="releaseChangeValid ? 'btn-danger clickable' : 'btn-outline-danger'"
                  :disabled="!releaseChangeValid"
                  @button-clicked="switchBranch()"
                >
                  <font-awesome-icon :icon="['fas', 'skull-crossbones']" />
                  {{ selectedVersionNeedsReset ? "Downgrade und zurücksetzen" : "Branch und Tag wechseln" }}
                  <font-awesome-icon :icon="['fas', 'skull-crossbones']" />
                </openwb-base-click-button>
              </div>
            </div>
          </template>
        </openwb-base-card>
      </form>
      <form
        v-if="!installAssistantActive"
        name="networkForm"
      >
        <openwb-base-card
          title="Netzwerk"
          :collapsible="true"
          :collapsed="true"
        >
          <openwb-base-alert subtype="info">
            Änderungen an diesen Einstellungen werden erst nach einem Neustart der Ladestation aktiv.
          </openwb-base-alert>
          <openwb-base-heading>
            Plug&Play Einstellungen
            <template #help>
              Diese Einstellungen werden für die Erkennung von Zähler-Kits und anderen openWB-Netzwerkkomponenten
              verwendet.<br />
              Eine Änderung ist nur in Ausnahmefällen erforderlich, wenn es im Netzwerk mehrere primary openWB-Systeme
              gibt.<br />
              Die Standardeinstellung ist <strong>192.168.193.250</strong> mit dem Präfix <strong>24</strong>.
            </template>
          </openwb-base-heading>
          <openwb-base-text-input
            v-model="pnpIpAddress"
            title="IP-Adresse"
            subtype="ipv4"
            required
          />
          <openwb-base-number-input
            v-model="pnpIpPrefix"
            title="Netzwerkpräfix"
            :min="8"
            :max="32"
            :step="1"
            required
          />
          <openwb-base-text-input
            :model-value="pnpSubnetMask"
            title="Subnetzmaske"
            subtype="ipv4"
            readonly
          />
          <template #footer>
            <div class="row justify-content-center w-100">
              <openwb-base-submit-buttons
                form-name="networkForm"
                :hide-defaults="true"
                save-id="saveNetworkSettings"
                @save="$emit('save', ['openWB/system/pnp_ip'])"
                @reset="$emit('reset', ['openWB/system/pnp_ip'])"
              />
            </div>
          </template>
        </openwb-base-card>
      </form>
    </div>
  </div>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import {
  faArrowAltCircleUp as fasArrowAltCircleUp,
  faUndo as fasUndo,
  faPowerOff as fasPowerOff,
  faDownload as fasDownload,
  faSkullCrossbones as fasSkullCrossbones,
  faCodeBranch as fasCodeBranch,
  faCodeCommit as fasCodeCommit,
  faTag as fasTag,
  faHashtag as fasHashtag,
  faDesktop as fasDesktop,
} from "@fortawesome/free-solid-svg-icons";
import { faPython as fabPython, faGithub as fabGithub } from "@fortawesome/free-brands-svg-icons";
library.add(
  fasArrowAltCircleUp,
  fasUndo,
  fasPowerOff,
  fasDownload,
  fasHashtag,
  fasDesktop,
  fasSkullCrossbones,
  fasCodeBranch,
  fabPython,
  fabGithub,
  fasTag,
  fasCodeCommit,
);
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

import ComponentState from "../components/mixins/ComponentState.vue";

export default {
  name: "OpenwbSystemView",
  components: {
    FontAwesomeIcon,
  },
  mixins: [ComponentState],
  props: {
    installAssistantActive: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  // "save" and "reset" are already defined in ComponentState but check is failing if not defined here?
  emits: ["save", "reset", "sendCommand"],
  data() {
    return {
      mqttTopics: [
        { topic: "openWB/chargepoint/+/config", writeable: false },
        { topic: "openWB/chargepoint/+/get/current_branch", writeable: false },
        { topic: "openWB/chargepoint/+/get/version", writeable: false },
        { topic: "openWB/general/extern", writeable: false },
        { topic: "openWB/system/available_branches", writeable: false },
        { topic: "openWB/system/current_branch", writeable: false },
        { topic: "openWB/system/current_branch_commit", writeable: false },
        { topic: "openWB/system/current_commit", writeable: false },
        { topic: "openWB/system/current_commit_timestamp", writeable: false },
        { topic: "openWB/system/current_commit_hash", writeable: false },
        { topic: "openWB/system/current_missing_commits", writeable: false },
        { topic: "openWB/system/hostname", writeable: false },
        { topic: "openWB/system/ip_address", writeable: false },
        { topic: "openWB/system/mac_address", writeable: false },
        { topic: "openWB/system/os_version", writeable: false },
        { topic: "openWB/system/pnp_ip", writeable: true },
        { topic: "openWB/system/python_runtime_version", writeable: false },
        { topic: "openWB/system/secondary_auto_update", writeable: false }, // exclude from generic saves.
        { topic: "openWB/system/serial_number", writeable: false },
        { topic: "openWB/system/version", writeable: false },
      ],
      warningAcknowledged: false,
      selectedTag: "*HEAD*",
      selectedBranch: null,
      pendingDowngrade: null,
      resetAcknowledged: false,
    };
  },
  computed: {
    targetBranch: {
      get() {
        return this.selectedBranch ?? this.$store.state.mqtt["openWB/system/current_branch"];
      },
      set(value) {
        this.selectedBranch = value;
        this.selectedTag = "*HEAD*";
      },
    },
    selectedVersionMetadata() {
      return this.versionMetadata(this.targetBranch, this.selectedTag);
    },
    unavailableBranches() {
      return ["Release", "Beta"].filter((branch) => this.branchUnavailable(branch));
    },
    selectedBranchUnavailable() {
      return this.branchUnavailable(this.targetBranch);
    },
    selectedVersionNeedsReset() {
      return this.needsVersionReset(this.selectedVersionMetadata) === true;
    },
    canDowngrade() {
      return this.$store.state.mqtt["openWB/system/security/access/DataManagement"] === true;
    },
    pnpIp: {
      get() {
        return this.$store.state.mqtt["openWB/system/pnp_ip"] || { address: "", prefix: 8 };
      },
      set(value) {
        this.updateState("openWB/system/pnp_ip", value);
      },
    },
    pnpIpAddress: {
      get() {
        return this.pnpIp.address;
      },
      set(value) {
        this.pnpIp = { ...this.pnpIp, address: value };
      },
    },
    pnpIpPrefix: {
      get() {
        return this.pnpIp.prefix;
      },
      set(value) {
        this.pnpIp = { ...this.pnpIp, prefix: value };
      },
    },
    pnpSubnetMask() {
      return this.cidrPrefixToSubnetMask(this.pnpIpPrefix);
    },
    externalChargePoints: {
      get() {
        let chargePoints = this.getWildcardTopics("openWB/chargepoint/+/config");
        let myObj = {};
        for (const [key, element] of Object.entries(chargePoints)) {
          if (element.type === "external_openwb") {
            myObj[key] = element;
          }
        }
        return myObj;
      },
    },
    updateAvailable() {
      return (
        this.$store.state.mqtt["openWB/system/current_branch_commit"] &&
        this.$store.state.mqtt["openWB/system/current_branch_commit"] !=
          this.$store.state.mqtt["openWB/system/current_commit"]
      );
    },
    releaseChangeValid() {
      return (
        !this.selectedBranchUnavailable &&
        this.needsVersionReset(this.selectedVersionMetadata) !== null &&
        (!this.selectedVersionNeedsReset || this.canDowngrade) &&
        this.targetBranch !== undefined &&
        this.$store.state.mqtt["openWB/system/available_branches"] !== undefined &&
        this.targetBranch in this.$store.state.mqtt["openWB/system/available_branches"] &&
        "tags" in this.$store.state.mqtt["openWB/system/available_branches"][this.targetBranch] &&
        this.selectedTag in this.$store.state.mqtt["openWB/system/available_branches"][this.targetBranch]["tags"]
      );
    },
    branchGroups() {
      const releaseBranch = "Release";
      const betaBranch = "Beta";
      const developmentBranch = "master";
      const officialBranches = [releaseBranch, betaBranch];

      const compareBranches = (a, b) => {
        if (a.value == b.value) return 0;
        if (a.value == releaseBranch) return -1;
        if (b.value == releaseBranch) return 1;
        if (a.value == betaBranch) return -1;
        if (b.value == betaBranch) return 1;
        if (a.value == developmentBranch) return -1;
        if (b.value == developmentBranch) return 1;
        if (a.value > b.value) return 1;
        if (a.value < b.value) return -1;
        return 0;
      };

      var source = this.$store.state.mqtt["openWB/system/available_branches"];
      var groups = [
        { label: "Allgemein", options: [] },
        { label: "Alpha-Zweig", options: [] },
        { label: "Experimentell", options: [] },
      ];
      if (source !== undefined) {
        let targetGroup;
        for (const [key, value] of Object.entries(source)) {
          if (this.branchUnavailable(key)) continue;
          if (officialBranches.includes(key)) {
            targetGroup = 0;
          } else if (key == developmentBranch) {
            targetGroup = 1;
          } else {
            targetGroup = 2;
          }
          groups[targetGroup].options.push({
            value: key,
            text: `${key} (${value.commit})`,
          });
        }
        groups[0].options.sort(compareBranches);
        groups[1].options.sort(compareBranches);
      }
      return groups;
    },
    branchTagOptions() {
      const compareTags = (a, b) => {
        if (a.value == b.value) return 0;
        if (a.value == "*HEAD*") return -1;
        if (b.value == "*HEAD*") return 1;

        const splitVersion = (version) => {
          const versionParts = version.split("-");
          const versionSemver = versionParts[0].split(".").map(Number);
          let versionSuffix;
          if (versionParts.length > 1) {
            versionSuffix = versionParts[1].split(".");
            versionSuffix[1] = Number(versionSuffix[1]);
          } else {
            versionSuffix = ["release", 0];
          }
          return {
            semver: versionSemver,
            suffix: versionSuffix,
          };
        };

        const aVersion = splitVersion(a.value);
        const bVersion = splitVersion(b.value);
        if (aVersion.semver[0] > bVersion.semver[0]) return -1;
        if (aVersion.semver[0] < bVersion.semver[0]) return 1;
        if (aVersion.semver[1] > bVersion.semver[1]) return -1;
        if (aVersion.semver[1] < bVersion.semver[1]) return 1;
        if (aVersion.semver[2] > bVersion.semver[2]) return -1;
        if (aVersion.semver[2] < bVersion.semver[2]) return 1;
        switch (aVersion.suffix[0].toLowerCase()) {
          case "alpha":
            if (["beta", "rc", "release", "patch"].includes(bVersion.suffix[0].toLowerCase())) return -1;
            if (aVersion.suffix[1] > bVersion.suffix[1]) return -1;
            if (aVersion.suffix[1] < bVersion.suffix[1]) return 1;
            break;
          case "beta":
            if (["alpha"].includes(bVersion.suffix[0].toLowerCase())) return -1;
            if (["rc", "release", "patch"].includes(bVersion.suffix[0].toLowerCase())) return 1;
            if (aVersion.suffix[1] > bVersion.suffix[1]) return -1;
            if (aVersion.suffix[1] < bVersion.suffix[1]) return 1;
            break;
          case "rc":
            if (["alpha", "beta"].includes(bVersion.suffix[0].toLowerCase())) return -1;
            if (["release", "patch"].includes(bVersion.suffix[0].toLowerCase())) return 1;
            if (aVersion.suffix[1] > bVersion.suffix[1]) return -1;
            if (aVersion.suffix[1] < bVersion.suffix[1]) return 1;
            break;
          case "release":
            if (["alpha", "beta", "rc"].includes(bVersion.suffix[0].toLowerCase())) return -1;
            if (["patch"].includes(bVersion.suffix[0].toLowerCase())) return 1;
            break;
          case "patch":
            if (["alpha", "beta", "rc", "release"].includes(bVersion.suffix[0].toLowerCase())) return -1;
            if (aVersion.suffix[1] > bVersion.suffix[1]) return -1;
            if (aVersion.suffix[1] < bVersion.suffix[1]) return 1;
            break;
        }
        return 0;
      };

      if (
        this.targetBranch === undefined ||
        this.$store.state.mqtt["openWB/system/available_branches"] === undefined ||
        !(this.targetBranch in this.$store.state.mqtt["openWB/system/available_branches"])
      ) {
        return [];
      }
      var source = this.$store.state.mqtt["openWB/system/available_branches"][this.targetBranch]["tags"];
      var options = [];
      if (source !== undefined) {
        for (const [key, value] of Object.entries(source)) {
          options.unshift({
            value: key,
            text: value,
          });
        }
      }
      return options.sort(compareTags);
    },
  },
  beforeMount() {
    this.sendSystemCommand("systemFetchVersions");
  },
  methods: {
    branchUnavailable(branch) {
      const tags = this.$store.state.mqtt["openWB/system/available_branches"]?.[branch]?.tags;
      return (branch === "Release" || branch === "Beta") && tags != null && Object.keys(tags).length === 0;
    },
    versionMetadata(branch, tag) {
      const metadata = this.$store.state.mqtt["openWB/system/available_branches"]?.[branch]?.metadata;
      return (tag === "*HEAD*" ? metadata : metadata?.tags?.[tag]) ?? null;
    },
    needsVersionReset(metadata) {
      const currentHash = this.$store.state.mqtt["openWB/system/current_commit_hash"];
      const currentTime = this.$store.state.mqtt["openWB/system/current_commit_timestamp"];
      if (
        !metadata?.commit ||
        !currentHash ||
        !Number.isFinite(metadata.timestamp) ||
        metadata.timestamp <= 0 ||
        !Number.isFinite(currentTime) ||
        currentTime <= 0
      ) {
        return null;
      }
      return metadata.commit !== currentHash && metadata.timestamp <= currentTime;
    },
    requestVersionChange(branch, tag) {
      if (this.branchUnavailable(branch)) return;
      const metadata = this.versionMetadata(branch, tag);
      const needsReset = this.needsVersionReset(metadata);
      if (needsReset === null) {
        this.sendSystemCommand("systemFetchVersions");
        return;
      }
      if (needsReset) {
        if (!this.canDowngrade) return;
        this.resetAcknowledged = false;
        // Bind confirmation to this commit, not a branch/tag which can move.
        this.pendingDowngrade = { branch, tag, target_commit: metadata.commit };
        return;
      }
      this.sendSystemCommand("systemUpdate", { branch, tag });
    },
    confirmDowngrade(event) {
      const target = this.pendingDowngrade;
      const confirmed = event === "downgrade" && this.canDowngrade;
      if (confirmed && (!this.resetAcknowledged || !target)) return;

      this.pendingDowngrade = null;
      this.resetAcknowledged = false;
      if (!confirmed) return;

      const metadata = this.versionMetadata(target.branch, target.tag);
      if (metadata?.commit !== target.target_commit || this.needsVersionReset(metadata) !== true) {
        this.$root.postClientMessage(
          "Die Versionsdaten haben sich geändert oder fehlen. Bitte wähle das Ziel erneut.",
          "warning",
        );
        this.sendSystemCommand("systemFetchVersions");
        return;
      }

      this.sendSystemCommand("systemDowngrade", { ...target, reset: true });
    },
    cidrPrefixToSubnetMask(prefix) {
      const prefixNumber = Number(prefix);
      if (!Number.isInteger(prefixNumber) || prefixNumber < 0 || prefixNumber > 32) {
        return "";
      }

      if (prefixNumber === 0) {
        return "0.0.0.0";
      }

      const mask = (0xffffffff << (32 - prefixNumber)) >>> 0;
      const octets = [(mask >>> 24) & 255, (mask >>> 16) & 255, (mask >>> 8) & 255, mask & 255];
      return octets.join(".");
    },
    sendSystemCommand(command, data = {}) {
      this.$emit("sendCommand", {
        command: command,
        data: data,
      });
    },
    updateConfiguration(key, event) {
      console.debug("updateConfiguration", key, event);
      this.updateState(key, event.value, event.object);
    },
    systemReboot() {
      this.sendSystemCommand("systemReboot");
    },
    systemShutdown() {
      this.sendSystemCommand("systemShutdown");
    },
    systemUpdate() {
      // NEVER offer/confirm a factory reset from the normal Update button.
      this.sendSystemCommand("systemUpdate", {});
      // reload hint is handled by page blocker
    },
    switchBranch() {
      this.requestVersionChange(this.targetBranch, this.selectedTag);
      // reload hint is handled by page blocker
    },
    filterComponentsByType(components, type) {
      return Object.keys(components)
        .filter((key) => {
          return components[key].type.includes(type);
        })
        .reduce((obj, key) => {
          return {
            ...obj,
            [key]: components[key],
          };
        }, {});
    },
  },
};
</script>

<style scoped>
.missing-commits {
  overflow-y: scroll;
  max-height: 20rem;
}
.table {
  width: 100%;
  margin-top: 20px;
  border-collapse: collapse;
}

.table th,
.table td {
  padding: 10px;
  text-align: left;
  border: 1px solid #ddd;
}

.table-striped tbody tr:nth-child(odd) {
  background-color: #f9f9f9;
}
</style>
