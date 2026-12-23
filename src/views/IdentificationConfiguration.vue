<template>
  <!-- modal dialogs -->
  <openwb-base-modal-dialog
    :show="showIdTagModal"
    :title="isEditingIdTag ? 'ID-Tag bearbeiten' : 'ID-Tag hinzufügen'"
    subtype="success"
    :buttons="[
      {
        text: isEditingIdTag ? 'Speichern' : 'ID-Tag hinzufügen',
        event: 'confirm',
        subtype: 'success',
        disabled: !modalIdTagValid,
      },
    ]"
    @modal-result="saveIdTag($event)"
  >
    <form
      name="idTagForm"
      @submit.prevent
    >
      <openwb-base-alert
        v-if="modalIdTagKeyError"
        subtype="danger"
      >
        {{ modalIdTagKeyError }}
      </openwb-base-alert>
      <openwb-base-text-input
        v-model="modalIdTag.key"
        title="ID-Tag"
        subtype="text"
        required
        :disabled="isEditingIdTag"
        empty-value=""
        :validator="(value) => getIdTagKeyError(value) ?? true"
      />
      <openwb-base-text-input
        v-model="modalIdTag.name"
        title="Name"
        subtype="text"
        required
        empty-value=""
      />
      <openwb-base-textarea
        v-model="modalIdTag.comment"
        title="Kommentar"
        subtype="text"
        rows="5"
      />
    </form>
  </openwb-base-modal-dialog>
  <!-- main content -->
  <div class="optionalComponents">
    <form name="optionalComponentsForm">
      <openwb-base-card title="Identifikation">
        <openwb-base-alert subtype="info">
          <p>
            Eine ausführliche Anleitung findest Du hier:
            <a
              :href="`https://wiki.openwb.de/doku.php?id=openwb:vc:${systemVersion}:software:einstell-konfig:einstellungen:identifikation`"
              target="_blank"
              rel="noopener noreferrer"
            >
              Wiki-Beitrag zur Identifikation
            </a>
          </p>
          Die Identifikation kann zum Entsperren von Ladepunkten und Verbrauchern sowie zur Zuordnung von Fahrzeugen
          genutzt werden und kann auf mehreren Wegen erfolgen:
          <ul>
            <li>Über einen RFID-Reader (optional in der openWB verbaut, z.B. anhand des Lieferscheins prüfen).</li>
            <li>
              Durch die automatische Fahrzeugerkennung der openWB Pro/ Pro+ (in den Einstellungen der openWB Pro
              aktivieren).
            </li>
            <li>Durch manuelle Eingabe einer ID an einer openWB mit Display.</li>
          </ul>
          <p>Bei openWB Pro/Pro+ werden RFID-Tags nur bei angestecktem Fahrzeug erfasst!</p>
          <p>
            Für die Erkennung kann auch ein Muster (mittels Wildcards) hinterlegt werden. Ein Fragezeichen (?)
            entspricht dabei einem Zeichen, ein Stern (*) beliebig vielen Zeichen. So ist bspw. die Erkennung von
            Fahrzeugen mit wechselnder ID (u.a. Fahrzeuge der VW Gruppe) möglich.<br />
            Es wird davon abgeraten, Muster für die Entsperrung von öffentlich zugänglichen Ladepunkten zu nutzen, um
            unbefugten Zugriff zu vermeiden.
          </p>
        </openwb-base-alert>
        <openwb-base-button-group-input
          title="Identifikation aktivieren"
          :model-value="$store.state.mqtt['openWB/optional/rfid/active']"
          :buttons="[
            {
              buttonValue: false,
              text: 'Aus',
              class: 'btn-outline-danger',
            },
            {
              buttonValue: true,
              text: 'An',
              class: 'btn-outline-success',
            },
          ]"
          @update:model-value="updateState('openWB/optional/rfid/active', $event)"
        />
        <openwb-base-alert
          v-if="$store.state.mqtt['openWB/general/extern'] === true"
          subtype="info"
          class="mt-3"
        >
          Weitere Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
        </openwb-base-alert>
        <openwb-base-textarea
          v-else-if="$store.state.mqtt['openWB/optional/rfid/active'] === true"
          title="Erkannte ID-Tags"
          readonly
          disabled
          :model-value="idTagList.join('\n')"
        />
      </openwb-base-card>
      <openwb-base-heading> ID-Tags verwalten </openwb-base-heading>
      <openwb-base-card
        title="ID-Tags"
        :collapsible="true"
        :collapsed="true"
      >
        <template #header>
          <font-awesome-icon :icon="['fas', 'tags']" />
          ID-Tags
        </template>
        <template #actions>
          <openwb-base-avatar
            v-if="
              $store.state.mqtt['openWB/general/extern'] === false &&
              $store.state.mqtt['openWB/optional/rfid/active'] === true
            "
            class="bg-success clickable"
            @click="openAddIdTagModal"
          >
            <font-awesome-icon :icon="['fas', 'plus']" />
          </openwb-base-avatar>
        </template>
        <openwb-base-alert
          v-if="$store.state.mqtt['openWB/general/extern'] === true"
          subtype="info"
        >
          Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
          befindet.<br />
          Die Verwaltung der ID-Tags bitte auf der "primary" openWB durchführen.
        </openwb-base-alert>
        <openwb-base-alert
          v-else-if="$store.state.mqtt['openWB/optional/rfid/active'] === false"
          subtype="info"
        >
          Diese Einstellungen sind nur verfügbar, wenn Identifikation aktiviert ist.
        </openwb-base-alert>
        <div v-else>
          <openwb-base-alert subtype="info">
            Hier können ID-Tags mit einem Namen und einem optionalen Kommentar angelegt werden. Die gespeicherten
            ID-Tags werden bei den Zuordnungen auf dieser Seite zur Auswahl angeboten. Zugeordnet und in den Ladepunkt-
            Profilen, Fahrzeugen und Verbrauchern gespeichert wird weiterhin nur der ID-Tag selbst.
          </openwb-base-alert>
          <openwb-base-alert
            v-if="sortedIdTags.length === 0"
            subtype="info"
          >
            Es wurden noch keine ID-Tags angelegt.
          </openwb-base-alert>
          <openwb-base-card
            v-for="tag in sortedIdTags"
            :key="tag.key"
            :collapsible="true"
            :collapsed="true"
          >
            <template #header>
              <font-awesome-icon :icon="['fas', 'tag']" />
              {{ tag.name }} ({{ tag.key }})
            </template>
            <template #actions="slotProps">
              <template v-if="!slotProps.collapsed">
                <openwb-base-avatar
                  class="bg-warning clickable"
                  @click="openEditIdTagModal(tag, $event)"
                >
                  <font-awesome-icon :icon="['fas', 'pen']" />
                </openwb-base-avatar>
                <openwb-base-avatar
                  class="bg-danger clickable ml-2"
                  @click="removeIdTag(tag.key, $event)"
                >
                  <font-awesome-icon :icon="['fas', 'trash']" />
                </openwb-base-avatar>
              </template>
            </template>
            <p
              v-if="tag.comment"
              class="mb-0"
              style="white-space: pre-line"
            >
              {{ tag.comment }}
            </p>
            <p
              v-else
              class="mb-0 text-muted font-italic"
            >
              Kein Kommentar hinterlegt.
            </p>
          </openwb-base-card>
        </div>
      </openwb-base-card>
      <openwb-base-heading> Entsperren von Ladepunkten (gekoppelt an Ladepunkt-Profil) </openwb-base-heading>
      <openwb-base-card
        title="Ladepunkt-Profile"
        :collapsible="true"
        :collapsed="true"
      >
        <template #header>
          <font-awesome-layers class="fa-lg">
            <font-awesome-icon :icon="['far', 'file']" />
            <font-awesome-icon
              :icon="['fas', 'charging-station']"
              transform="shrink-8"
            />
          </font-awesome-layers>
          Ladepunkt-Profile
        </template>
        <openwb-base-alert
          v-if="$store.state.mqtt['openWB/general/extern'] === true"
          subtype="info"
        >
          Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
          befindet.<br />
          Die Konfiguration zum Entsperren von Ladepunkten bitte auf der "primary" openWB durchführen.
        </openwb-base-alert>
        <openwb-base-alert
          v-else-if="$store.state.mqtt['openWB/optional/rfid/active'] === false"
          subtype="info"
        >
          Diese Einstellungen sind nur verfügbar, wenn Identifikation aktiviert ist.
        </openwb-base-alert>
        <div v-else>
          <openwb-base-alert subtype="info">
            Hier zugeordnete ID-Tags entsperren beim Scannen das jeweilige Ladepunkt-Profil. Der ID-Tag kann an jedem
            Ladepunkt genutzt werden, dem das entsprechende Ladepunkt-Profil zugeordnet wurde.
          </openwb-base-alert>
          <openwb-base-card
            v-for="(chargePointTemplate, chargePointTemplateKey) in chargePointTemplates"
            :key="chargePointTemplateKey"
            :collapsible="true"
            :collapsed="true"
          >
            <template #header>
              {{ chargePointTemplate.name }}
            </template>
            <template #actions="slotProps">
              <template v-if="slotProps.collapsed">
                <openwb-base-tooltip
                  v-if="chargePointTemplate.valid_tags?.length > 0"
                  class="mr-2"
                  description="ID-Tags zugeordnet"
                >
                  <font-awesome-icon :icon="['fas', 'tag']" />
                </openwb-base-tooltip>
                <openwb-base-tooltip
                  v-if="chargePointTemplate.disable_after_unplug === true"
                  description="Sperre nach Abstecken aktiv"
                >
                  <font-awesome-icon :icon="['fas', 'lock']" />
                </openwb-base-tooltip>
              </template>
            </template>
            <openwb-base-array-input
              v-if="$store.state.mqtt['openWB/optional/rfid/active'] === true"
              title="Zugeordnete ID-Tags"
              :no-elements-message="'&quot;' + chargePointTemplate.name + '&quot; sind keine ID-Tags zugeordnet.'"
              pattern="^[^\s].*[^\s]$"
              :valid-elements="idTagOptions"
              :model-value="chargePointTemplate.valid_tags"
              @update:model-value="updateState(chargePointTemplateKey, $event, 'valid_tags')"
            />
            <openwb-base-button-group-input
              title="Sperre nach Abstecken"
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
              :model-value="chargePointTemplate.disable_after_unplug"
              @update:model-value="updateState(chargePointTemplateKey, $event, 'disable_after_unplug')"
            >
              <template #help>
                Ist "Sperre nach Abstecken" aktiviert, wird der Ladepunkt mit Ladepunkt-Profil "{{
                  chargePointTemplate.name
                }}" nach Abstecken eines Fahrzeugs automatisch gesperrt. Ist die Funktion deaktiviert, bleibt der
                Ladepunkt entsperrt.
              </template>
            </openwb-base-button-group-input>
          </openwb-base-card>
        </div>
      </openwb-base-card>
      <openwb-base-heading> Zuordnung von Fahrzeugen </openwb-base-heading>
      <openwb-base-card
        title="Fahrzeuge"
        subtype="info"
        :collapsible="true"
        :collapsed="true"
      >
        <template #header>
          <font-awesome-icon :icon="['fas', 'car']" />
          Fahrzeuge
        </template>
        <openwb-base-alert
          v-if="$store.state.mqtt['openWB/general/extern'] === true"
          subtype="info"
        >
          Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary"
          befindet.<br />
          Die Konfiguration zur Fahrzeugzuordnung bitte auf der "primary" openWB durchführen.
        </openwb-base-alert>
        <openwb-base-alert
          v-else-if="$store.state.mqtt['openWB/optional/rfid/active'] === false"
          subtype="info"
        >
          Diese Einstellungen sind nur verfügbar, wenn Identifikation aktiviert ist.
        </openwb-base-alert>
        <div v-else>
          <openwb-base-alert subtype="info">
            Hier zugeordnete ID-Tags weisen dem Ladepunkt beim Scannen automatisch das jeweilige Fahrzeug zu. Ist bei
            Scannen des ID-Tags noch kein Fahrzeug angeschlossen muss dies zeitnah erfolgen, da der ID-Tag nach 5
            Minuten verworfen wird.
          </openwb-base-alert>
          <openwb-base-card
            v-for="vehicleId in vehicleIndexes"
            :key="vehicleId"
            subtype="info"
            :collapsible="true"
            :collapsed="true"
          >
            <template #header>
              <font-awesome-icon
                :icon="['fas', 'car']"
                class="fa-border"
                :style="{
                  backgroundColor: $store.state.mqtt['openWB/vehicle/' + vehicleId + '/color'],
                  color: getContrastColor($store.state.mqtt['openWB/vehicle/' + vehicleId + '/color']),
                  '--fa-border-color': getContrastColor($store.state.mqtt['openWB/vehicle/' + vehicleId + '/color']),
                }"
              />
              {{ $store.state.mqtt["openWB/vehicle/" + vehicleId + "/name"] }}
            </template>
            <template #actions="slotProps">
              <openwb-base-tooltip
                v-if="slotProps.collapsed && $store.state.mqtt['openWB/vehicle/' + vehicleId + '/tag_id']?.length > 0"
                description="ID-Tags zugeordnet"
              >
                <font-awesome-icon :icon="['fas', 'tag']" />
              </openwb-base-tooltip>
            </template>
            <openwb-base-array-input
              v-if="$store.state.mqtt['openWB/optional/rfid/active'] === true"
              title="Zugeordnete ID-Tags"
              :no-elements-message="
                '&quot;' +
                $store.state.mqtt['openWB/vehicle/' + vehicleId + '/name'] +
                '&quot; sind keine ID-Tags zugeordnet.'
              "
              pattern="^[^\s].*[^\s]$"
              :valid-elements="idTagOptions"
              :model-value="$store.state.mqtt['openWB/vehicle/' + vehicleId + '/tag_id']"
              @update:model-value="updateState('openWB/vehicle/' + vehicleId + '/tag_id', $event)"
            />
            <openwb-base-button-group-input
              v-if="vehicleId != 0"
              title="Standard-Fahrzeug nach Abstecken zuordnen"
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
              :model-value="
                $store.state.mqtt[
                  'openWB/vehicle/template/charge_template/' +
                    $store.state.mqtt['openWB/vehicle/' + vehicleId + '/charge_template']
                ].load_default
              "
              @update:model-value="
                updateState(
                  'openWB/vehicle/template/charge_template/' +
                    $store.state.mqtt['openWB/vehicle/' + vehicleId + '/charge_template'],
                  $event,
                  'load_default',
                )
              "
            >
              <template #help>
                Ist diese Option aktiviert, wird am Ladepunkt nach Abstecken auf das Standard-Fahrzeug zurückgesetzt.
                Die Option ist im Lade-Profil "{{
                  $store.state.mqtt[
                    "openWB/vehicle/template/charge_template/" +
                      $store.state.mqtt["openWB/vehicle/" + vehicleId + "/charge_template"]
                  ].name
                }}" gespeichert.<br />
                "Standard-Fahrzeug nach Abstecken" ist für alle Fahrzeuge
                {{
                  $store.state.mqtt[
                    "openWB/vehicle/template/charge_template/" +
                      $store.state.mqtt["openWB/vehicle/" + vehicleId + "/charge_template"]
                  ].load_default === true
                    ? "aktiviert"
                    : "deaktiviert"
                }}
                , denen dieses Lade-Profil zugeordnet wurde.
              </template>
            </openwb-base-button-group-input>
          </openwb-base-card>
        </div>
      </openwb-base-card>
      <template v-if="Object.keys(rfidConsumers).length > 0">
        <openwb-base-heading> Freischalten von Verbrauchern </openwb-base-heading>
        <openwb-base-card
          title="Verbraucher"
          subtype="purple"
          :collapsible="true"
          :collapsed="true"
        >
          <template #header>
            <font-awesome-icon :icon="['fas', 'plug']" />
            Verbraucher
          </template>
          <openwb-base-alert
            v-if="$store.state.mqtt['openWB/general/extern'] === true"
            subtype="info"
          >
            Die Verbraucher-Freischaltung bitte auf der "primary" openWB konfigurieren.
          </openwb-base-alert>
          <openwb-base-alert
            v-else-if="$store.state.mqtt['openWB/optional/rfid/active'] !== true"
            subtype="info"
          >
            Diese Einstellungen sind nur verfügbar, wenn Identifikation aktiviert ist.
          </openwb-base-alert>
          <div v-else>
            <openwb-base-alert subtype="info">
              Zugeordnete ID-Tags schalten den Verbraucher für den eingestellten Betriebsmodus frei. Die Freischaltung
              wird nach der eingestellten Wartezeit zurückgesetzt. RFID setzt die Verwendung des integrierten Zählers
              voraus. Der RFID-Reader der openWB wird gemeinsam mit den Ladepunkten genutzt.
            </openwb-base-alert>
            <openwb-base-card
              v-for="(consumer, topic) in rfidConsumers"
              :key="topic"
              subtype="purple"
              :collapsible="true"
              :collapsed="true"
            >
              <template #header>
                <font-awesome-icon
                  :icon="['fas', 'plug']"
                  class="fa-border"
                  :style="{
                    backgroundColor: consumer.color,
                    color: getContrastColor(consumer.color),
                    '--fa-border-color': getContrastColor(consumer.color),
                  }"
                />
                {{ consumer.name }}
              </template>
              <template #actions="slotProps">
                <openwb-base-tooltip
                  v-if="slotProps.collapsed && consumer.config.valid_tags?.length > 0"
                  description="ID-Tags zugeordnet"
                >
                  <font-awesome-icon :icon="['fas', 'tag']" />
                </openwb-base-tooltip>
              </template>
              <openwb-base-array-input
                title="Zugeordnete ID-Tags"
                :no-elements-message="`&quot;${consumer.name}&quot; sind keine ID-Tags zugeordnet.`"
                pattern="^[^\s].*[^\s]$"
                :valid-elements="idTagOptions"
                :model-value="consumer.config.valid_tags ?? []"
                @update:model-value="updateState(topic, $event, 'valid_tags')"
              />
              <openwb-base-select-input
                title="RFID-Tag zurücksetzen"
                :options="[
                  { value: 'after_time', text: 'Nach Zeit ab Freischaltung' },
                  { value: 'after_power_end', text: 'Nach Zeit nach Ende der Leistungsaufnahme' },
                ]"
                :model-value="consumer.config.rfid_reset ?? 'after_time'"
                @update:model-value="updateState(topic, $event, 'rfid_reset')"
              >
                <template #help>
                  Nach Ende der Leistungsaufnahme: Die Wartezeit beginnt, sobald der zuvor laufende Verbraucher
                  höchstens noch Standby-Leistung (35 W pro Phase) aufnimmt. Nimmt er wieder Leistung auf, beginnt die
                  Wartezeit beim nächsten Ende erneut.
                </template>
              </openwb-base-select-input>
              <openwb-base-number-input
                title="Wartezeit bis zum Zurücksetzen"
                unit="min"
                :min="consumer.config.rfid_reset === 'after_power_end' ? 0 : 1"
                :model-value="(consumer.config.rfid_timeout ?? 300) / 60"
                @update:model-value="updateState(topic, $event * 60, 'rfid_timeout')"
              >
                <template #help>Nach dem Zurücksetzen ist erneut eine Freischaltung per RFID erforderlich.</template>
              </openwb-base-number-input>
            </openwb-base-card>
          </div>
        </openwb-base-card>
      </template>
      <openwb-base-submit-buttons
        form-name="optionalComponentsForm"
        @save="$emit('save', mqttTopicsToPublish)"
        @reset="$emit('reset')"
        @defaults="$emit('defaults')"
      />
    </form>
  </div>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import {
  faCar as fasCar,
  faChargingStation as fasChargingStation,
  faLock as fasLock,
  faPlug as fasPlug,
  faPen as fasPen,
  faPlus as fasPlus,
  faTag as fasTag,
  faTags as fasTags,
  faTrash as fasTrash,
} from "@fortawesome/free-solid-svg-icons";
import { faFile as farFile } from "@fortawesome/free-regular-svg-icons";
import { FontAwesomeIcon, FontAwesomeLayers } from "@fortawesome/vue-fontawesome";

library.add(fasCar);
library.add(fasCar, fasChargingStation, fasLock, fasPen, fasPlug, fasPlus, fasTag, fasTags, fasTrash, farFile);

import ComponentState from "../components/mixins/ComponentState.vue";
import SystemVersion from "../components/mixins/SystemVersion.vue";

export default {
  name: "IdentificationConfigView",
  components: {
    FontAwesomeIcon,
    FontAwesomeLayers,
  },
  mixins: [ComponentState, SystemVersion],
  emits: ["save", "reset", "defaults"],
  data() {
    return {
      mqttTopics: [
        { topic: "openWB/chargepoint/+/config", writeable: false },
        { topic: "openWB/chargepoint/+/get/rfid", writeable: false },
        { topic: "openWB/chargepoint/+/get/rfid_timestamp", writeable: false },
        { topic: "openWB/chargepoint/+/get/vehicle_id", writeable: false },
        { topic: "openWB/chargepoint/+/set/rfid", writeable: false },
        { topic: "openWB/chargepoint/template/+", writeable: true },
        { topic: "openWB/consumer/+/module", writeable: false },
        { topic: "openWB/consumer/+/extra_meter", writeable: false },
        { topic: "openWB/consumer/+/config", writeable: true },
        { topic: "openWB/consumer/+/get/rfid", writeable: false },
        { topic: "openWB/consumer/+/set/rfid", writeable: false },
        { topic: "openWB/general/extern", writeable: false },
        { topic: "openWB/optional/rfid/active", writeable: true },
        { topic: "openWB/optional/rfid/tags/+", writeable: true },
        { topic: "openWB/vehicle/+/charge_template", writeable: false },
        { topic: "openWB/vehicle/+/color", writeable: false },
        { topic: "openWB/vehicle/+/name", writeable: false },
        { topic: "openWB/vehicle/+/tag_id", writeable: true },
        { topic: "openWB/vehicle/template/charge_template/+", writeable: true },
      ],
      tempIdTagList: {},
      showIdTagModal: false,
      editIdTagKey: null,
      modalIdTag: { key: "", name: "", comment: "" },
    };
  },
  computed: {
    rfidConsumers() {
      const modules = this.getWildcardTopics("openWB/consumer/+/module");
      return Object.fromEntries(
        Object.values(modules)
          .filter((consumer) => ["mqtt", "wallbox_socket"].includes(consumer.type))
          .map((consumer) => {
            const topic = `openWB/consumer/${consumer.id}/config`;
            return [topic, { ...consumer, config: this.$store.state.mqtt[topic] ?? {} }];
          })
          .filter(([, consumer]) => consumer.config.rfid_enabled),
      );
    },
    idTagList() {
      return Object.values(this.updateIdTagList());
    },
    idTags() {
      return Object.values(this.getWildcardTopics("openWB/optional/rfid/tags/+")).filter(
        (tag) => tag !== undefined && tag !== null,
      );
    },
    sortedIdTags() {
      return [...this.idTags].sort((a, b) => this.compareIdTags(a, b));
    },
    idTagOptions() {
      return this.sortedIdTags.map((tag) => ({ value: tag.key, label: `${tag.name} (${tag.key})` }));
    },
    modalIdTagKeyError() {
      return this.getIdTagKeyError(this.modalIdTag.key);
    },
    isEditingIdTag() {
      return this.editIdTagKey !== null;
    },
    modalIdTagValid() {
      return this.modalIdTag.key !== "" && this.modalIdTag.name.trim() !== "" && this.modalIdTagKeyError === undefined;
    },
    chargePointTemplates: {
      get() {
        return this.getWildcardTopics("openWB/chargepoint/template/+");
      },
    },
    vehicleIndexes: {
      get() {
        return this.getWildcardIndexList("openWB/vehicle/+/name");
      },
    },
  },
  methods: {
    getIdFromTopic(topic) {
      return topic.match(/(?:\/)([0-9]+)(?=\/)*/g)[0].replace(/[^0-9]+/g, "");
    },
    updateIdTagList() {
      Object.entries(
        // get all id-tag topics/values
        this.getWildcardTopics("^openWB/chargepoint/[^+/]+/[gs]et/(rfid|vehicle_id)$", true),
      ).forEach((entry) => {
        if (entry[1] !== null) {
          this.tempIdTagList[entry[1]] = `${entry[1]} (${
            entry[0].includes("/set/") ? "zugewiesen" : "erfasst"
          } an ${this.getChargePointName(this.getIdFromTopic(entry[0]))})`;
        }
      });
      Object.entries(this.getWildcardTopics("^openWB/consumer/[^+/]+/[gs]et/rfid$", true)).forEach(([topic, tag]) => {
        if (tag !== null) {
          const id = this.getIdFromTopic(topic);
          const name = this.$store.state.mqtt[`openWB/consumer/${id}/module`]?.name ?? `Verbraucher ${id}`;
          this.tempIdTagList[tag] = `${tag} (${topic.includes("/set/") ? "zugewiesen" : "erfasst"} an ${name})`;
        }
      });
      return this.tempIdTagList;
    },
    getChargePointName(chargePointIndex) {
      return this.$store.state.mqtt["openWB/chargepoint/" + chargePointIndex + "/config"]
        ? this.$store.state.mqtt["openWB/chargepoint/" + chargePointIndex + "/config"].name
        : "Ladepunkt " + chargePointIndex;
    },
    /* id-tag management */
    getIdTagTopic(key) {
      return `openWB/optional/rfid/tags/${key}`;
    },
    compareIdTags(a, b) {
      return (
        `${a.name} (${a.key})`.localeCompare(`${b.name} (${b.key})`, "de", { sensitivity: "base" }) ||
        a.key.localeCompare(b.key)
      );
    },
    getIdTagKeyError(key) {
      if (this.isEditingIdTag || key === "" || key === null || key === undefined) {
        return undefined;
      }
      if (!/^\S(.*\S)?$/.test(key)) {
        return "Der ID-Tag darf nicht mit einem Leerzeichen beginnen oder enden.";
      }
      if (/[/+#]/.test(key)) {
        return 'Der ID-Tag darf die Zeichen "/", "+" und "#" nicht enthalten.';
      }
      if (this.idTags.some((tag) => tag.key === key)) {
        return "Dieser ID-Tag ist bereits angelegt.";
      }
      return undefined;
    },
    focusFirstModalField() {
      // the modal is rendered on the next tick
      this.$nextTick(() => {
        document.querySelector("form[name='idTagForm'] input:not([disabled]):not([readonly])")?.focus();
      });
    },
    openAddIdTagModal(event) {
      // prevent further processing of the click event
      event.stopPropagation();
      this.editIdTagKey = null;
      this.modalIdTag = { key: "", name: "", comment: "" };
      this.showIdTagModal = true;
      this.focusFirstModalField();
    },
    openEditIdTagModal(tag, event) {
      // prevent further processing of the click event
      event.stopPropagation();
      this.editIdTagKey = tag.key;
      this.modalIdTag = { key: tag.key, name: tag.name, comment: tag.comment ?? "" };
      this.showIdTagModal = true;
      this.focusFirstModalField();
    },
    saveIdTag(modalResult) {
      this.showIdTagModal = false;
      if (modalResult !== "confirm" || !this.modalIdTagValid) {
        return;
      }
      const key = this.modalIdTag.key;
      this.updateState(this.getIdTagTopic(key), {
        ...this.$store.state.mqtt[this.getIdTagTopic(key)],
        key: key,
        name: this.modalIdTag.name.trim(),
        comment: this.modalIdTag.comment,
      });
      this.editIdTagKey = null;
      this.modalIdTag = { key: "", name: "", comment: "" };
    },
    removeIdTag(key, event) {
      // prevent further processing of the click event
      event.stopPropagation();
      // an undefined value is published as an empty payload and removes the retained topic
      this.updateState(this.getIdTagTopic(key), undefined);
    },
    getChargePointTemplateIndex(chargePointTemplate) {
      // get trailing characters as index
      return parseInt(chargePointTemplate.match(/([^/]+)$/)[0]);
    },
    /* vehicle management */
    getVehicleName(id) {
      return this.$store.state.mqtt["openWB/vehicle/" + id + "/name"]
        ? this.$store.state.mqtt["openWB/vehicle/" + id + "/name"]
        : "Fahrzeug " + id;
    },
  },
};
</script>
