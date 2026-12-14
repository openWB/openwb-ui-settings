<template>
  <nav class="navbar navbar-expand-xl bg-dark navbar-dark fixed-top">
    <a
      class="navbar-brand"
      href="/openWB/web/"
    >
      <span>openWB</span>
    </a>
    <button
      ref="navbarButton"
      class="navbar-toggler mr-auto"
      type="button"
      data-toggle="collapse"
      data-target="#collapsibleNavbar"
    >
      <span class="navbar-toggler-icon" />
    </button>
    <div
      id="collapsibleNavbar"
      ref="collapsibleNavbar"
      class="collapse navbar-collapse navbar-nav-scroll"
    >
      <ul class="navbar-nav mr-auto">
        <li
          v-if="accessAllowed('Status')"
          class="nav-item"
        >
          <router-link
            to="/Status"
            class="nav-link"
            active-class="active disabled"
          >
            Status
          </router-link>
        </li>
        <li class="nav-item dropdown nav-separator-before">
          <a
            class="nav-link dropdown-toggle"
            href="#"
            role="button"
            data-toggle="dropdown"
            aria-expanded="false"
          >
            Auswertungen
          </a>
          <div
            class="dropdown-menu"
            aria-labelledby="navbarDropdown"
          >
            <router-link
              v-if="accessAllowed('ChargeLog')"
              to="/Logging/ChargeLog"
              class="dropdown-item"
              active-class="active disabled"
            >
              Ladeprotokoll
            </router-link>
            <router-link
              v-if="accessAllowed('Chart')"
              to="/Logging/Chart"
              class="dropdown-item"
              active-class="active disabled"
            >
              Diagramme
            </router-link>
          </div>
        </li>
        <li class="nav-item dropdown nav-separator-before">
          <a
            class="nav-link dropdown-toggle"
            href="#"
            role="button"
            data-toggle="dropdown"
            aria-expanded="false"
          >
            Einstellungen
          </a>
          <div
            class="dropdown-menu"
            aria-labelledby="navbarDropdown"
          >
            <router-link
              v-if="accessAllowed('GeneralConfiguration')"
              to="/GeneralConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Allgemein
            </router-link>
            <router-link
              v-if="accessAllowed('DisplayConfiguration')"
              to="/DisplayConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Display
            </router-link>
            <router-link
              v-if="accessAllowed('IdentificationConfiguration')"
              to="/IdentificationConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Identifikation
            </router-link>
          </div>
        </li>
        <li class="nav-item dropdown">
          <a
            class="nav-link dropdown-toggle"
            href="#"
            role="button"
            data-toggle="dropdown"
            aria-expanded="false"
          >
            Ladeeinstellungen
          </a>
          <div
            class="dropdown-menu"
            aria-labelledby="navbarDropdown"
          >
            <router-link
              v-if="accessAllowed('GeneralChargeConfiguration')"
              to="/GeneralChargeConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Übergreifendes
            </router-link>
            <router-link
              v-if="accessAllowed('SurplusChargeConfiguration')"
              to="/SurplusChargeConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Überschuss-Laden
            </router-link>
            <router-link
              v-if="accessAllowed('ActiveBatControlConfiguration')"
              to="/ActiveBatControlConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Speichersteuerung
            </router-link>
          </div>
        </li>
        <li class="nav-item dropdown">
          <a
            class="nav-link dropdown-toggle"
            href="#"
            role="button"
            data-toggle="dropdown"
            aria-expanded="false"
          >
            Konfiguration
          </a>
          <div
            class="dropdown-menu"
            aria-labelledby="navbarDropdown"
          >
            <router-link
              v-if="accessAllowed('HardwareInstallation')"
              to="/HardwareInstallation"
              class="dropdown-item"
              active-class="active disabled"
            >
              Geräte und Komponenten
            </router-link>
            <router-link
              v-if="accessAllowed('LoadManagementConfiguration')"
              to="/LoadManagementConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Lastmanagement
            </router-link>
            <router-link
              v-if="accessAllowed('ForecastConfiguration')"
              to="/ForecastConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              PV-Prognose
            </router-link>
            <router-link
              v-if="accessAllowed('ElectricityPricesConfiguration')"
              to="/ElectricityPricesConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Energiekosten
            </router-link>
            <router-link
              v-if="accessAllowed('ChargePointInstallation')"
              to="/ChargePointInstallation"
              class="dropdown-item"
              active-class="active disabled"
            >
              Ladepunkte
            </router-link>
            <router-link
              v-if="accessAllowed('VehicleConfiguration')"
              to="/VehicleConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Fahrzeuge
            </router-link>
            <router-link
              v-if="accessAllowed('ConsumerConfiguration')"
              to="/ConsumerConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Verbraucher
            </router-link>
            <router-link
              v-if="accessAllowed('IoConfiguration')"
              to="/IoConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Ein-/Ausgänge
            </router-link>
            <div
              v-if="accessAllowed('LegacySmartHomeConfiguration') && legacySmarthomeActive"
              class="dropdown-divider"
            />
            <a
              v-if="accessAllowed('LegacySmartHomeConfiguration') && legacySmarthomeActive"
              href="modules/legacy_smart_home/smarthomeconfig.php"
              class="dropdown-item"
              target="_blank"
            >
              SmartHome
            </a>
          </div>
        </li>
        <li class="nav-item dropdown">
          <a
            class="nav-link dropdown-toggle"
            href="#"
            role="button"
            data-toggle="dropdown"
            aria-expanded="false"
          >
            System
          </a>
          <div
            class="dropdown-menu"
            aria-labelledby="navbarDropdown"
          >
            <router-link
              v-if="accessAllowed('InstallAssistant')"
              to="/System/InstallAssistant"
              class="dropdown-item"
              active-class="active disabled"
            >
              Einrichtungsassistent
            </router-link>
            <router-link
              v-if="accessAllowed('CloudConfiguration')"
              to="/System/CloudConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              openWB Cloud
            </router-link>
            <router-link
              v-if="accessAllowed('MqttBridgeConfiguration')"
              to="/System/MqttBridgeConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              MQTT-Brücken
            </router-link>
            <router-link
              v-if="accessAllowed('DebugConfiguration')"
              to="/System/DebugConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Fehlersuche
            </router-link>
            <router-link
              v-if="accessAllowed('Support')"
              to="/System/Support"
              class="dropdown-item"
              active-class="active disabled"
            >
              Support
            </router-link>
            <router-link
              v-if="accessAllowed('DataManagement')"
              to="/System/DataManagement"
              class="dropdown-item"
              active-class="active disabled"
            >
              Datenverwaltung
            </router-link>
            <router-link
              v-if="accessAllowed('SecurityConfiguration')"
              to="/System/SecurityConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              Sicherheit
            </router-link>
            <router-link
              v-if="accessAllowed('SystemConfiguration')"
              to="/System/SystemConfiguration"
              class="dropdown-item"
              active-class="active disabled"
            >
              System
            </router-link>
            <router-link
              v-if="accessAllowed('TenantEnergyConfiguration')"
              to="/System/Abrechnung"
              class="dropdown-item"
              active-class="active disabled"
            >
              Abrechnung
            </router-link>
            <router-link
              v-if="accessAllowed('LegalSettings')"
              to="/System/LegalSettings"
              class="dropdown-item"
              active-class="active disabled"
            >
              Rechtliches
            </router-link>
          </div>
        </li>
        <!-- <li
          v-if="nodeEnv !== 'production'"
          class="nav-item dropdown nav-separator-before"
        >
          <a
            class="nav-link dropdown-toggle"
            href="#"
            role="button"
            data-toggle="dropdown"
            aria-expanded="false"
          >
            Beispiele
          </a>
          <div class="dropdown-menu" aria-labelledby="navbarDropdown">
            <router-link
              to="/TestingStore"
              class="dropdown-item"
              active-class="active disabled"
            >
              VUEX Store
            </router-link>
          </div>
        </li> -->
        <li class="nav-item nav-separator-before">
          <a
            class="nav-link"
            href="https://wiki.openwb.de/"
            target="_blank"
          >
            Wiki
            <font-awesome-icon :icon="['fas', 'external-link-alt']" />
          </a>
        </li>
        <li
          v-if="accessAllowed('SystemConfiguration')"
          class="nav-item nav-separator-before d-flex d-xl-none align-items-center"
        >
          <openwb-system-reboot
            compact
            @send-command="$emit('sendCommand', $event)"
          />
          <span class="ml-2">
            <openwb-system-shutdown
              compact
              @send-command="$emit('sendCommand', $event)"
            />
          </span>
        </li>
      </ul>
    </div>
    <div class="ml-auto d-flex flex-row align-items-center">
      <div
        v-if="accessAllowed('SystemConfiguration')"
        class="dropdown d-none d-xl-block mr-2"
      >
        <button
          type="button"
          class="btn btn-outline-light btn-sm dropdown-toggle"
          data-toggle="dropdown"
          aria-label="Betrieb"
          title="Betrieb"
          aria-expanded="false"
        >
          <font-awesome-icon :icon="['fas', 'power-off']" />
        </button>
        <div class="dropdown-menu dropdown-menu-right">
          <openwb-system-reboot
            menu-item
            @send-command="$emit('sendCommand', $event)"
          />
          <openwb-system-shutdown
            menu-item
            @send-command="$emit('sendCommand', $event)"
          />
        </div>
      </div>
      <div id="info-target" />
      <div id="user-target" />
      <div id="message-target" />
    </div>
  </nav>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import { faExternalLinkAlt as fasExternalLinkAlt, faPowerOff as fasPowerOff } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";
import ComponentState from "./mixins/ComponentState.vue";
import OpenwbSystemReboot from "./OpenwbSystemReboot.vue";
import OpenwbSystemShutdown from "./OpenwbSystemShutdown.vue";

library.add(fasExternalLinkAlt, fasPowerOff);

export default {
  name: "OpenwbNavBar",
  components: {
    FontAwesomeIcon,
    OpenwbSystemReboot,
    OpenwbSystemShutdown,
  },
  mixins: [ComponentState],
  emits: ["sendCommand"],
  data() {
    return {
      mqttTopics: [
        { topic: "openWB/system/security/access/+", writeable: false },
        { topic: "openWB/general/legacy_smarthome_active", writeable: false },
      ],
    };
  },
  computed: {
    nodeEnv() {
      return import.meta.env.MODE;
    },
    accessAllowed() {
      return (page) => {
        return this.$store.state.mqtt[`openWB/system/security/access/${page}`] === true;
      };
    },
    legacySmarthomeActive() {
      return this.$store.state.mqtt["openWB/general/legacy_smarthome_active"] !== false;
    },
  },
  watch: {
    $route() {
      // imitate bootstraps close behavior
      this.$refs["collapsibleNavbar"].classList.remove("show");
      this.$refs["navbarButton"].classList.add("collapsed");
      this.$refs["navbarButton"].setAttribute("aria-expanded", false);
    },
  },
};
</script>

<style scoped>
.navbar {
  box-shadow: 0 4px 8px 4px rgba(0, 0, 0, 0.15);
}

/* hide dropdowns without items */
.nav-item.dropdown:not(:has(.dropdown-menu a)) {
  display: none;
}

.nav-item.nav-separator-before:not(:first-child) {
  border-left: none;
  margin-left: 0px;
  padding-left: 0px;
  border-top: 1px solid rgba(255, 255, 255, 0.5);
  margin-top: 5px;
  padding-top: 5px;
}

.nav-item.nav-separator-after:not(:last-child) {
  border-right: none;
  margin-right: 0px;
  padding-right: 0px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.5);
  margin-bottom: 5px;
  padding-bottom: 5px;
}

/* navbar is quite big, use xl breakpoint as reference for expanding */
/* ToDo: dynamic collapsing based on available width and content */
@media (min-width: 1200px) {
  .nav-item.nav-separator-before:not(:first-child) {
    border-left: 1px solid rgba(255, 255, 255, 0.5);
    margin-left: 5px;
    padding-left: 5px;
    border-top: none;
    margin-top: 0px;
    padding-top: 0px;
  }

  .nav-item.nav-separator-after:not(:last-child) {
    border-right: 1px solid rgba(255, 255, 255, 0.5);
    margin-right: 5px;
    padding-right: 5px;
    border-bottom: none;
    margin-bottom: 0px;
    padding-bottom: 0px;
  }
}
</style>
