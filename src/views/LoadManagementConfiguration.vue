<template>
  <div class="loadManagementConfig">
    <form name="loadManagementConfigForm">
      <openwb-base-card
        title="Einstellungen"
        :collapsible="true"
        :collapsed="true"
      >
        <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
          <openwb-base-alert subtype="info">
            Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
          </openwb-base-alert>
        </div>
        <div v-else>
          <openwb-base-alert
            v-if="!installAssistantActive"
            subtype="info"
          >
            Die Konfiguration für die externe Steuerung durch den Netzbetreiber (RSE, EMS, §14a) erfolgt in den
            <router-link to="/IoConfiguration">Einstellungen der Ein-/Ausgänge</router-link> im Bereich der Aktionen.
          </openwb-base-alert>
          <openwb-base-button-group-input
            title="Fahrzeuge, die nicht mit Sollstrom laden"
            :buttons="[
              {
                buttonValue: false,
                text: 'nicht berücksichtigen',
                class: 'btn-outline-danger',
              },
              {
                buttonValue: true,
                text: 'berücksichtigen',
                class: 'btn-outline-success',
              },
            ]"
            :model-value="$store.state.mqtt['openWB/counter/config/consider_less_charging']"
            @update:model-value="updateState('openWB/counter/config/consider_less_charging', $event)"
          >
            <template #help>
              <p>
                Wenn angesteckte Fahrzeuge, die nicht oder nicht mit der Sollstromstärke laden, im Lastmanagement
                berücksichtigt werden, wird für diese der Sollstrom reserviert. Dadurch können bei Eingreifen des
                Lastmanagements andere Fahrzeuge und gesteuerte Verbraucher möglicherweise nur mit reduzierter Leistung
                betrieben werden und der reservierte Strom wird nicht genutzt. Wenn die Fahrzeuge wieder Leistung
                beziehen, z.B. um zu klimatisieren, nutzen sie den für sie reservierten Strom.
              </p>
              <p>
                Wenn angesteckte Fahrzeuge, die nicht oder nicht mit der Sollstromstärke laden, nicht im Lastmanagement
                berücksichtigt werden, wird für diese auch kein Strom bei vorliegender Ladefreigabe reserviert bzw. es
                wird nur der tatsächlich genutzte Strom im Lastmanagement berücksichtigt. Andere Fahrzeuge und
                gesteuerte Verbraucher können dadurch mit höherer Leistung betrieben werden. Wenn die maximalen
                Lastmanagement-Grenzen fast erreicht sind und die Fahrzeuge wieder Leistung beziehen, z.B. um zu
                klimatisieren, kann es zu einer kurzzeitigen Überschreitung der Lastmanagement-Grenzen kommen, bis im
                nächsten Zyklus die Stromstärken aller Ladepunkte und gesteuerten Verbraucher an die neue Situation
                angepasst wurden. Das kurzzeitige Überschreiten der Maximal-Werte stellt für die Sicherungen in der
                Regel kein Problem dar.
              </p>
            </template>
          </openwb-base-button-group-input>
          <openwb-base-heading> Vorhandene Zählermodule </openwb-base-heading>
          <openwb-base-alert subtype="info">
            Das Lastmanagement berücksichtigt bei allen Zählern die maximalen Phasenströme. Zusätzlich gilt die
            eingestellte maximale Leistung für Bezug und Einspeisung. Bei einem Zwischenzähler deaktiviert 0 kW die
            zusätzliche Leistungsgrenze.<br />
            Wenn ein Zähler nicht auslesbar ist, wird weiterhin versucht, diesen auszulesen und nach 60s die angenommene
            Leistung im Fehlerfall verwendet, die unten für jeden Zähler eingestellt wird, um eine Überlast zu
            vermeiden. Die angenommene Leistung wird gleichmäßig auf die Phasen verteilt.<br />
            Üblicherweise sind Hausanschlüsse mit 24kW und 3*35A bzw. 43kW und 3*63A abgesichert.
          </openwb-base-alert>
          <openwb-base-card
            v-for="counter in counterConfigs"
            :key="counter.id"
            :collapsible="true"
            :collapsed="true"
            subtype="danger"
          >
            <template #header>
              <font-awesome-icon
                :icon="['fas', 'gauge-high']"
                class="fa-border"
                :style="{
                  backgroundColor: counter.color,
                  color: getContrastColor(counter.color),
                  '--fa-border-color': getContrastColor(counter.color),
                }"
              />
              {{ counter.name }}
            </template>
            <openwb-base-number-input
              v-if="counter.id == gridCounterId"
              title="Maximale Leistung"
              :min="1"
              :step="0.1"
              required
              unit="kW"
              :model-value="$store.state.mqtt['openWB/counter/' + counter.id + '/config/max_total_power'] / 1000"
              @update:model-value="
                updateState('openWB/counter/' + counter.id + '/config/max_total_power', $event * 1000)
              "
            >
              <template #help> Maximal zulässige Leistung für den EVU-Zähler. </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              v-else
              title="Maximale Leistung"
              :min="0"
              :step="0.1"
              required
              unit="kW"
              :model-value="($store.state.mqtt['openWB/counter/' + counter.id + '/config/max_power_limit'] ?? 0) / 1000"
              @update:model-value="
                updateState('openWB/counter/' + counter.id + '/config/max_power_limit', Math.round($event * 1000))
              "
            >
              <template #help>
                Begrenzt Bezug und Einspeisung an diesem Zwischenzähler auf denselben Leistungswert. Die Grenzwerte pro
                Phase gelten weiterhin. Bei 0 kW ist die zusätzliche Leistungsgrenze deaktiviert.
              </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              title="Maximaler Strom L1"
              :min="6"
              :step="1"
              unit="A"
              required
              :model-value="$store.state.mqtt['openWB/counter/' + counter.id + '/config/max_currents'][0]"
              @update:model-value="updateState('openWB/counter/' + counter.id + '/config/max_currents', $event, '0')"
            >
              <template #help> Maximal zulässiger Strom für die Phase 1 dieses (Zwischen-)Zählers. </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              title="Maximaler Strom L2"
              :min="6"
              :step="1"
              unit="A"
              required
              :model-value="$store.state.mqtt['openWB/counter/' + counter.id + '/config/max_currents'][1]"
              @update:model-value="updateState('openWB/counter/' + counter.id + '/config/max_currents', $event, '1')"
            >
              <template #help> Maximal zulässiger Strom für die Phase 2 dieses (Zwischen-)Zählers. </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              title="Maximaler Strom L3"
              :min="6"
              :step="1"
              unit="A"
              required
              :model-value="$store.state.mqtt['openWB/counter/' + counter.id + '/config/max_currents'][2]"
              @update:model-value="updateState('openWB/counter/' + counter.id + '/config/max_currents', $event, '2')"
            >
              <template #help> Maximal zulässiger Strom für die Phase 3 dieses (Zwischen-)Zählers. </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              title="Verfügbare Leistung im Fehlerfall"
              :min="0"
              :step="0.1"
              unit="kW"
              :model-value="$store.state.mqtt['openWB/counter/' + counter.id + '/config/max_power_errorcase'] / 1000"
              @update:model-value="
                updateState('openWB/counter/' + counter.id + '/config/max_power_errorcase', $event * 1000)
              "
            >
              <template #help>
                Leistung, die im Fehlerfall dieses (Zwischen-)Zählers für die darunter angeschlossenen Ladepunkte und
                Verbraucher als verfügbar angenommen wird. Die Leistung wird als gleicher Strom auf allen 3 Phasen
                angenommen: Bei einphasiger Ladung steht daher nur ca. 1/3 dieser Leistung zur Verfügung.
              </template>
            </openwb-base-number-input>
            <openwb-base-button-group-input
              title="Als Hausverbrauch berücksichtigen?"
              :buttons="[
                {
                  buttonValue: 'home_consumption',
                  text: 'Ja',
                  class: 'btn-outline-success',
                },
                {
                  buttonValue: 'auto_home_consumption',
                  text: 'Automatisch',
                  class: 'btn-outline-info',
                },
                {
                  buttonValue: 'no_home_consumption',
                  text: 'Nein',
                  class: 'btn-outline-danger',
                },
              ]"
              :model-value="getHomeConsumptionCounterMode(counter.id)"
              @update:model-value="setHomeConsumptionCounterMode(counter.id, $event)"
            >
              <template #help>
                Mit dieser Einstellung legen Sie fest, ob ein Zähler in die Hausverbrauchsberechnung einfließt. <br />
                Ja: Der lokale Verbrauch dieses Zählers wird als Hausverbrauch berücksichtigt. <br />
                Nein: Der lokale Verbrauch dieses Zählers wird getrennt vom Hausverbrauch erfasst. <br />
                Automatisch: Der Zähler übernimmt die Einstellung des übergeordneten Zählers. <br />

                Der lokale Verbrauch entspricht der Leistung am jeweiligen Zähler abzüglich der vorzeichenbehafteten
                Leistungen der direkt untergeordneten Komponenten, Ladepunkte und Verbraucher. Für untergeordnete Zähler
                und Verbraucher wird jeweils separat ausgewertet, ob ihr Verbrauch zum Hausverbrauch zählt. <br />
                "Automatisch" ist die Standardeinstellung und eignet sich, wenn die Einstellung für mehrere Zähler
                übernommen werden soll. Wichtig: Wenn alle Zähler auf "Automatisch" stehen, wird die Einstellung entlang
                der Zählerhierarchie weitervererbt. Für den obersten Zähler wird "Automatisch" wie "Ja" behandelt.
                Dadurch wird standardmäßig der Hausverbrauch erfasst.
              </template>
            </openwb-base-button-group-input>
          </openwb-base-card>
          <openwb-base-heading> Vorhandene Wechselrichtermodule </openwb-base-heading>
          <openwb-base-card
            v-for="inverter in inverterConfigs"
            :key="inverter.id"
            :collapsible="true"
            :collapsed="true"
            subtype="success"
          >
            <template #header>
              <font-awesome-icon
                :icon="['fas', 'solar-panel']"
                class="fa-border"
                :style="{
                  backgroundColor: inverter.color,
                  color: getContrastColor(inverter.color),
                  '--fa-border-color': getContrastColor(inverter.color),
                }"
              />
              {{ inverter.name }}
            </template>
            <openwb-base-number-input
              title="Maximale Ausgangsleistung des Wechselrichters"
              :min="0"
              :step="0.1"
              unit="kW"
              required
              :model-value="$store.state.mqtt['openWB/pv/' + inverter.id + '/config/max_ac_out'] / 1000"
              @update:model-value="updateState('openWB/pv/' + inverter.id + '/config/max_ac_out', $event * 1000)"
            >
              <template #help> Bei 0 kW erfolgt keine Berücksichtigung der maximalen Ausgangsleistung. </template>
            </openwb-base-number-input>
          </openwb-base-card>
          <openwb-base-heading> Vorhandene Speichermodule </openwb-base-heading>
          <openwb-base-card
            v-for="bat in batConfigs"
            :key="bat.id"
            :collapsible="true"
            :collapsed="true"
            subtype="warning"
          >
            <template #header>
              <font-awesome-icon
                :icon="['fas', 'car-battery']"
                class="fa-border"
                :style="{
                  backgroundColor: bat.color,
                  color: getContrastColor(bat.color),
                  '--fa-border-color': getContrastColor(bat.color),
                }"
              />
              {{ bat.name }}
            </template>
            <openwb-base-number-input
              title="Maximale Leistung des Speichers"
              :min="0"
              :step="0.1"
              unit="kW"
              required
              :model-value="$store.state.mqtt['openWB/bat/' + bat.id + '/config/max_power'] / 1000"
              @update:model-value="updateState('openWB/bat/' + bat.id + '/config/max_power', $event * 1000)"
            >
              <template #help>
                Die maximale Leistung wird lediglich für eine Plausibilitätsprüfung der Speicherwerte genutzt. Bei 0kW
                erfolgt keine Prüfung.
              </template>
            </openwb-base-number-input>
          </openwb-base-card>
        </div>
      </openwb-base-card>
      <openwb-base-card
        title="Prioritäten"
        :collapsible="true"
        :collapsed="true"
      >
        <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
          <openwb-base-alert subtype="info">
            Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
          </openwb-base-alert>
        </div>
        <div v-else>
          <sortable-list
            v-model="loadManagementPriorityList"
            title="Prioritätenliste"
            :labels="loadManagementPriorityLabels"
            :nesting="true"
            :max-nesting-depth="1"
            :show-priority="true"
            @delete-group="deleteLoadManagementPriorityGroup"
            @rename-group="renameLoadManagementPriorityGroup"
          >
            <template #help>
              Reihenfolge der Fahrzeug- und Verbraucher-Prioritäten für das Lastmanagement.<br />
              Die Reihenfolge kann durch Drag & Drop geändert werden.<br />
              Elemente können in Gruppen zusammengefasst werden. Alle Elemente innerhalb einer Gruppe erhalten die
              gleiche Priorität und werden im Lastmanagement gleichrangig behandelt.
            </template>
          </sortable-list>
          <openwb-base-text-input
            v-model="newGroupName"
            title="Gruppe hinzufügen"
            subtype="group"
            :validator="validateGroupName"
            :empty-value="null"
            :add-button="true"
            @input:add="addLoadManagementPriorityGroup"
          >
            <template #help>
              Gruppen ermöglichen das Zusammenfassen von Fahrzeugen oder Verbrauchern für die Prioritäten-Steuerung.
              Elemente können per Drag & Drop in eine Gruppe verschoben werden (maximal eine Verschachtelungsebene).
              Gruppen können umbenannt (Stift-Symbol oder Klick auf den Namen) und gelöscht werden. Beim Löschen bleiben
              die enthaltenen Elemente erhalten und werden eine Ebene nach oben verschoben.
            </template>
          </openwb-base-text-input>
        </div>
      </openwb-base-card>
      <openwb-base-card
        title="Struktur"
        :collapsible="true"
        :collapsed="true"
      >
        <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
          <openwb-base-alert subtype="info">
            Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
          </openwb-base-alert>
        </div>
        <div v-else>
          <sortable-list
            title="Anordnung der Komponenten"
            :model-value="$store.state.mqtt['openWB/counter/get/hierarchy']"
            :labels="hierarchyLabels"
            :linked-meters="consumerLinkedMeterNames"
            @update:model-value="updateState('openWB/counter/get/hierarchy', $event)"
          >
            <template #help>
              Durch die Anordnung der Komponenten werden Abhängigkeiten abgebildet.<br />
              An erster Stelle muss eine Zählerkomponente stehen, die den Netzanschlusspunkt erfasst. Dafür kann auch
              ein virtueller Zähler genutzt werden.<br />
              Die weiteren Komponenten müssen hierarchisch so angeordnet werden, wie sie auch physisch im Stromnetz
              angeschlossen werden.<br />
              Bei DC-gekoppelten Speichern sind diese hinter dem zugehörigen Wechselrichter zu platzieren, damit die
              Abhängigkeit in der Regelung berücksichtigt werden kann.
            </template>
          </sortable-list>
        </div>
      </openwb-base-card>
      <openwb-base-submit-buttons
        form-name="loadManagementConfigForm"
        @save="$emit('save', mqttTopicsToPublish)"
        @reset="$emit('reset')"
        @defaults="$emit('defaults')"
      />
    </form>
  </div>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import { faSolarPanel as fasSolarPanel, faGaugeHigh as fasGaugeHigh } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

library.add(fasSolarPanel, fasGaugeHigh);

import ComponentState from "../components/mixins/ComponentState.vue";
import SystemVersion from "../components/mixins/SystemVersion.vue";
import SortableList from "../components/OpenwbSortableList.vue";

export default {
  name: "OpenwbLoadManagementConfigView",
  components: {
    SortableList,
    FontAwesomeIcon,
  },
  mixins: [ComponentState, SystemVersion],
  props: {
    installAssistantActive: {
      type: Boolean,
      required: false,
      default: false,
    },
  },
  emits: ["sendCommand", "save", "reset", "defaults"],
  data() {
    return {
      mqttTopics: [
        { topic: "openWB/bat/+/config/max_power", writeable: true },
        { topic: "openWB/chargepoint/+/config", writeable: false },
        { topic: "openWB/consumer/+/extra_meter", writeable: false },
        { topic: "openWB/consumer/+/module", writeable: false },
        { topic: "openWB/counter/+/config/is_home_consumption_counter", writeable: true },
        { topic: "openWB/counter/+/config/max_currents", writeable: true },
        { topic: "openWB/counter/+/config/max_power_limit", writeable: true },
        { topic: "openWB/counter/+/config/max_power_errorcase", writeable: true },
        { topic: "openWB/counter/+/config/max_total_power", writeable: true },
        { topic: "openWB/counter/config/consider_less_charging", writeable: true },
        { topic: "openWB/counter/get/hierarchy", writeable: true },
        { topic: "openWB/counter/get/loadmanagement_prios", writeable: true },
        { topic: "openWB/general/extern", writeable: false },
        { topic: "openWB/pv/+/config/max_ac_out", writeable: true },
        { topic: "openWB/system/device/+/component/+/config", writeable: false },
        { topic: "openWB/vehicle/+/name", writeable: false },
      ],
      newGroupName: null,
    };
  },
  computed: {
    componentConfigurations() {
      return this.getWildcardTopics("openWB/system/device/+/component/+/config") || {};
    },
    componentConfigs: {
      get() {
        return (type) => {
          let installedComponentsConfigs = this.componentConfigurations || {};
          return Object.keys(installedComponentsConfigs)
            .filter((key) => {
              return installedComponentsConfigs[key]?.type.includes(type);
            })
            .reduce((obj, key) => {
              return {
                ...obj,
                [key]: installedComponentsConfigs[key],
              };
            }, {});
        };
      },
    },
    counterConfigs: {
      get() {
        return this.componentConfigs("counter");
      },
    },
    counterOptions() {
      var myOptions = [];
      for (const element of Object.values(this.componentConfigurations)) {
        if (this.isComponentType(element?.type, "counter")) {
          myOptions.push({ value: element.id, text: element.name });
        }
      }
      return myOptions.sort((a, b) => {
        if (a.text == b.text) {
          return 0;
        }
        return a.text > b.text ? 1 : -1;
      });
    },
    gridCounterId() {
      const hierarchy = this.$store.state.mqtt["openWB/counter/get/hierarchy"];
      if (!Array.isArray(hierarchy) || hierarchy.length === 0) return undefined;
      return hierarchy[0]?.id;
    },
    inverterConfigs: {
      get() {
        return this.componentConfigs("inverter");
      },
    },
    batConfigs: {
      get() {
        return this.componentConfigs("bat");
      },
    },
    hierarchyLabels: {
      get() {
        let labels = {};
        const hierarchy = this.$store.state.mqtt["openWB/counter/get/hierarchy"];
        if (!Array.isArray(hierarchy)) {
          return labels;
        }
        for (const element of hierarchy) {
          labels = {
            ...labels,
            ...this.getElementTreeNames(element),
          };
        }
        return labels;
      },
    },
    consumerLinkedMeterNames() {
      const topics = this.getWildcardTopics("openWB/consumer/+/extra_meter") || {};
      const extraMeterLinks = [];
      for (const [topic, counterId] of Object.entries(topics)) {
        if (counterId === null || counterId === undefined) continue;
        const match = topic.match(/^openWB\/consumer\/([^/]+)\/extra_meter$/);
        if (!match) continue;
        extraMeterLinks.push({ consumerId: String(match[1]), counterId: String(counterId) });
      }

      const names = {};
      for (const { consumerId, counterId } of extraMeterLinks) {
        const component = this.getComponent(counterId);
        names[consumerId] = component?.name ?? counterId;
      }
      return names;
    },
    loadManagementPriorityList: {
      get() {
        const priorityList = this.$store.state.mqtt["openWB/counter/get/loadmanagement_prios"] || [];
        if (!Array.isArray(priorityList)) return [];
        return priorityList;
      },
      set(newList) {
        this.updateState("openWB/counter/get/loadmanagement_prios", newList);
      },
    },
    loadManagementPriorityLabels: {
      get() {
        const labels = {};
        const processItems = (items) => {
          items.forEach((item) => {
            switch (item.type) {
              case "group": {
                if (item.label) {
                  labels[`group-${item.id}`] = item.label;
                }
                if (Array.isArray(item.children)) {
                  processItems(item.children);
                }
                break;
              }
              case "vehicle": {
                const vehicleId = String(item.id);
                const name = this.$store.state.mqtt[`openWB/vehicle/${vehicleId}/name`];
                if (name) {
                  labels[`vehicle-${item.id}`] = name;
                }
                break;
              }
              case "consumer": {
                const name = this.$store.state.mqtt[`openWB/consumer/${item.id}/module`]?.name;
                if (name) {
                  labels[`consumer-${item.id}`] = name;
                }
                break;
              }
            }
          });
        };
        processItems(this.loadManagementPriorityList);
        return labels;
      },
    },
    getHcSourceIdOptions() {
      let options = [
        {
          value: null,
          text: "von openWB berechnen (in 99% der Fälle die richtige Einstellung)",
        },
      ];
      let groups = [
        {
          label: "Eingerichtete Zähler-Komponenten",
          options: [...this.counterOptions],
        },
      ];
      return { options: options, groups: groups };
    },
  },
  methods: {
    getElementTreeNames(element) {
      let myNames = {};
      switch (element.type) {
        case "cp": {
          const chargePoint = this.getChargePoint(element.id);
          if (chargePoint) {
            myNames[element.id] = chargePoint.name;
          }
          break;
        }
        case "consumer": {
          const consumer = this.$store.state.mqtt[`openWB/consumer/${element.id}/module`];
          if (consumer?.name) {
            myNames[element.id] = consumer.name;
          }
          break;
        }
        default: {
          const component = this.getComponent(element.id);
          if (component?.name) {
            myNames[element.id] = component.name;
          }
        }
      }
      element.children.forEach((child) => {
        myNames = { ...myNames, ...this.getElementTreeNames(child) };
      });
      return myNames;
    },
    getComponent(componentIndex) {
      let myComponent = undefined;
      Object.keys(this.$store.state.mqtt).forEach((value) => {
        if (value.match("^openWB/system/device/[0-9]+/component/" + componentIndex + "/config$")) {
          myComponent = this.$store.state.mqtt[value];
        }
      });
      return myComponent;
    },
    getChargePoint(chargePointIndex) {
      let myChargePoint = undefined;
      Object.keys(this.$store.state.mqtt).forEach((value) => {
        if (value.match("^openWB/chargepoint/" + chargePointIndex + "/config$")) {
          myChargePoint = this.$store.state.mqtt[value];
        }
      });
      return myChargePoint;
    },
    isComponentType(componentType, verifier) {
      return componentType?.split("_").includes(verifier);
    },
    validateGroupName(value) {
      return (
        value &&
        value.trim().length > 0 &&
        !this.loadManagementPriorityList.some((item) => item.type === "group" && item.label === value.trim())
      );
    },
    addLoadManagementPriorityGroup() {
      const label = this.newGroupName?.trim();
      if (!label) return;
      const newGroup = {
        type: "group",
        label: label,
        id: `group-${Date.now()}`,
        children: [],
      };
      const updatedList = [...this.loadManagementPriorityList, newGroup];
      this.loadManagementPriorityList = updatedList;
      this.newGroupName = null;
    },
    deleteLoadManagementPriorityGroup(groupId) {
      const unwrapGroup = (items) => {
        const result = [];
        items.forEach((item) => {
          if (item.type === "group" && item.id === groupId) {
            // Promote children instead of keeping the group
            if (Array.isArray(item.children)) {
              result.push(...item.children);
            }
          } else if (item.type === "group" && Array.isArray(item.children)) {
            // Recursively check nested groups
            result.push({
              ...item,
              children: unwrapGroup(item.children),
            });
          } else {
            result.push(item);
          }
        });
        return result;
      };
      const updatedList = unwrapGroup(this.loadManagementPriorityList);
      this.loadManagementPriorityList = updatedList;
    },
    renameLoadManagementPriorityGroup({ id, label }) {
      const rename = (items) => {
        return items.map((item) => {
          if (item.type === "group" && item.id === id) {
            return { ...item, label };
          }
          if (item.children) {
            return { ...item, children: rename(item.children) };
          }
          return item;
        });
      };
      this.loadManagementPriorityList = rename(this.loadManagementPriorityList);
    },
    getHomeConsumptionCounterMode(counterId) {
      const counterModeTopic = `openWB/counter/${counterId}/config/is_home_consumption_counter`;
      const counterModeValue = this.$store.state.mqtt[counterModeTopic];
      // Frontend default: solange kein Wert vorhanden ist, wird "Automatisch" vorausgewählt.
      if (counterModeValue === undefined || counterModeValue === null) {
        return "auto_home_consumption";
      }

      if (counterModeValue === "home_consumption") {
        return "home_consumption";
      } else if (counterModeValue === "no_home_consumption") {
        return "no_home_consumption";
      } else {
        return "auto_home_consumption";
      }
    },
    setHomeConsumptionCounterMode(counterId, value) {
      const counterModeTopic = `openWB/counter/${counterId}/config/is_home_consumption_counter`;
      if (value === "home_consumption") {
        this.updateState(counterModeTopic, "home_consumption");
        return;
      } else if (value === "no_home_consumption") {
        this.updateState(counterModeTopic, "no_home_consumption");
        return;
      }

      this.updateState(counterModeTopic, "auto_home_consumption");
    },
  },
};
</script>
