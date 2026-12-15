<template>
  <div class="batteryConfig">
    <form name="batteryConfigForm">
      <openwb-base-card title="Passive Speicherbeachtung (PV)">
        <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
          <openwb-base-alert subtype="info">
            Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
          </openwb-base-alert>
        </div>
        <div v-else>
          <openwb-base-alert subtype="info">
            Die Regelmodi der Speicherbeachtung erfolgen "passiv" durch Anpassung der Ladeleistung der Fahrzeuge und der
            Leistung der gesteuerten Verbraucher. PV-Überschuss wird, je nach Konfiguration, den Fahrzeugen und
            Verbrauchern zugeteilt oder dem Speicher überlassen. Netz- und Speicherbezug wird, sofern nicht anders
            konfiguriert, vermieden.
          </openwb-base-alert>
          <openwb-base-button-group-input
            v-model="batMode"
            title="Ladepriorität"
            :buttons="[{ buttonValue: 'ev_mode' }, { buttonValue: 'bat_mode' }, { buttonValue: 'min_soc_bat_mode' }]"
          >
            <template #label-ev_mode>
              <font-awesome-icon
                fixed-width
                :icon="['fas', 'car-side']"
              />
              /
              <font-awesome-icon
                fixed-width
                :icon="['fas', 'plug']"
              />
              Fzg./Verbr.
            </template>
            <template #label-bat_mode>
              <font-awesome-icon
                fixed-width
                :icon="['fas', 'fa-car-battery']"
              />
              Speicher
            </template>
            <template #label-min_soc_bat_mode>
              <font-awesome-icon
                fixed-width
                :icon="['fas', 'fa-battery-half']"
              />
              Nach SoC des Speichers
            </template>
            <template #help>
              <div v-if="batMode === 'ev_mode'">
                Der Überschuss wird vorrangig für die Fahrzeugladung und den Betrieb der gesteuerten Verbraucher
                verwendet. Können Fahrzeuge und Verbraucher nicht den gesamten Überschuss nutzen, wird der verbleibende
                Überschuss in den Speicher geladen.
              </div>
              <div v-if="batMode === 'bat_mode'">
                Der gesamte Überschuss wird in den Speicher geladen. Ist die maximale Ladeleistung des Speichers
                erreicht und es wird eingespeist, steht dieser Überschuss unter Beachtung der jeweiligen
                Einschaltbedingungen für die Fahrzeugladung und den Betrieb der gesteuerten Verbraucher zur Verfügung.
              </div>
              <div v-if="batMode === 'min_soc_bat_mode'">
                Verhält sich bis zum Erreichen des Mindest-SoC wie "Ladepriorität Speicher" und danach wie
                "Ladepriorität Fahrzeuge und Verbraucher" - fällt der Speicher wieder unter den Mindest-SoC, erhält er
                erneut Vorrang, bis er den Maximal-SoC erreicht hat. Die maximale Leistung der Speicherbe- und entladung
                lässt sich hier festlegen.
              </div>
            </template>
          </openwb-base-button-group-input>
          <div v-if="batMode === 'min_soc_bat_mode'">
            <openwb-base-range-input
              title="Mindest-SoC des Speichers"
              :min="0"
              :max="100"
              :step="1"
              unit="%"
              required
              :model-value="$store.state.mqtt['openWB/general/chargemode_config/bat/min_soc']"
              @update:model-value="
                (updateState('openWB/general/chargemode_config/bat/min_soc', $event),
                updateState(
                  'openWB/general/chargemode_config/bat/max_soc',
                  $store.state.mqtt['openWB/general/chargemode_config/bat/min_soc'] <
                    $store.state.mqtt['openWB/general/chargemode_config/bat/max_soc']
                    ? $store.state.mqtt['openWB/general/chargemode_config/bat/max_soc']
                    : $event,
                ))
              "
            >
              <template #help>
                Unterhalb des Mindest-SoC wird vorhandener PV-Überschuss bevorzugt in den Speicher geladen. Oberhalb des
                Mindest-SoC haben die Fahrzeugladung und der Betrieb der gesteuerten Verbraucher Priorität - außer der
                Speicher ist zuvor unter den Mindest-SoC gefallen: dann behält der Speicher die Priorität, bis er den
                Maximal-SoC erreicht hat.
              </template>
            </openwb-base-range-input>
            <openwb-base-range-input
              title="Maximal-SoC des Speichers"
              :min="0"
              :max="100"
              :step="1"
              unit="%"
              required
              :model-value="$store.state.mqtt['openWB/general/chargemode_config/bat/max_soc']"
              @update:model-value="
                (updateState('openWB/general/chargemode_config/bat/max_soc', $event),
                updateState(
                  'openWB/general/chargemode_config/bat/min_soc',
                  $store.state.mqtt['openWB/general/chargemode_config/bat/max_soc'] >
                    $store.state.mqtt['openWB/general/chargemode_config/bat/min_soc']
                    ? $store.state.mqtt['openWB/general/chargemode_config/bat/min_soc']
                    : $event,
                ))
              "
            >
              <template #help>
                Wird der Maximal-SoC überschritten, darf der Speicher bis zum Erreichen des Mindest-SoC zur
                Fahrzeugladung und zum Betrieb der gesteuerten Verbraucher mitbenutzt werden.
              </template>
            </openwb-base-range-input>
            <openwb-base-alert
              v-if="
                $store.state.mqtt['openWB/general/chargemode_config/bat/min_soc'] ==
                $store.state.mqtt['openWB/general/chargemode_config/bat/max_soc']
              "
              subtype="info"
            >
              Bei identischen SoC Angaben findet keine Speicherhysterese statt.
            </openwb-base-alert>
            <openwb-base-heading> Speicher-Ladeleistung unterhalb Mindest-SoC </openwb-base-heading>
            <openwb-base-button-group-input
              title="Nur eine bestimmte Ladeleistung reservieren"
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
              :model-value="$store.state.mqtt['openWB/general/chargemode_config/bat/power_reserve_active']"
              @update:model-value="updateState('openWB/general/chargemode_config/bat/power_reserve_active', $event)"
            >
              <template
                v-if="$store.state.mqtt['openWB/general/chargemode_config/bat/power_reserve_active']"
                #help
              >
                ACHTUNG: Der hier eingestellte Wert darf die maximale Ladeleistung des Speichers nicht überschreiten!<br />
                Befindet sich der Speicher unterhalb des Mindest-SoC, wird er mit der hier eingestellten
                Speicherladeleistung geladen. Verbleibender Überschuss steht für die Fahrzeugladung und den Betrieb der
                gesteuerten Verbraucher zur Verfügung.
              </template>
              <template
                v-else
                #help
              >
                Befindet sich der Speicher unterhalb des Mindest-SoC, wird er priorisiert geladen.
              </template>
            </openwb-base-button-group-input>
            <openwb-base-number-input
              v-if="$store.state.mqtt['openWB/general/chargemode_config/bat/power_reserve_active']"
              title="Reservierte Ladeleistung"
              :min="0.1"
              :step="0.1"
              unit="kW"
              required
              :model-value="$store.state.mqtt['openWB/general/chargemode_config/bat/power_reserve'] / 1000"
              @update:model-value="updateState('openWB/general/chargemode_config/bat/power_reserve', $event * 1000)"
            />
            <openwb-base-heading> Speicher-SoC oberhalb Maximal-SoC </openwb-base-heading>
            <openwb-base-button-group-input
              title="Entladung des Speichers erlauben"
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
              :model-value="$store.state.mqtt['openWB/general/chargemode_config/bat/power_discharge_active']"
              @update:model-value="updateState('openWB/general/chargemode_config/bat/power_discharge_active', $event)"
            >
              <template
                v-if="$store.state.mqtt['openWB/general/chargemode_config/bat/power_discharge_active']"
                #help
              >
                ACHTUNG: Der hier eingestellte Wert darf die maximale Entladeleistung des Speichers nicht überschreiten!
                Wird der Maximal-SoC überschritten, werden die Fahrzeugladung und der Betrieb der gesteuerten
                Verbraucher mit der hier eingestellten Speicherentladeleistung unterstützt. Der Speicher darf bis zum
                Mindest-SoC entladen werden. Die erlaubte Entladeleistung des Speichers wird dem Überschuss zum
                Erreichen der Einschaltschwelle hinzugerechnet.
              </template>
              <template
                v-else
                #help
              >
                Oberhalb des Maximal-SoC wird der Speicher nicht für die Fahrzeugladung oder den Betrieb der gesteuerten
                Verbraucher mitgenutzt.
              </template>
            </openwb-base-button-group-input>
            <openwb-base-number-input
              v-if="$store.state.mqtt['openWB/general/chargemode_config/bat/power_discharge_active']"
              title="Erlaubte Entladeleistung"
              :min="0.1"
              :step="0.1"
              unit="kW"
              required
              :model-value="$store.state.mqtt['openWB/general/chargemode_config/bat/power_discharge'] / 1000"
              @update:model-value="updateState('openWB/general/chargemode_config/bat/power_discharge', $event * 1000)"
            />
          </div>
        </div>
      </openwb-base-card>
      <openwb-base-card title="Aktive Speichersteuerung">
        <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
          <openwb-base-alert subtype="info">
            Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
          </openwb-base-alert>
        </div>
        <openwb-base-alert
          v-else
          subtype="warning"
          class="mb-3"
        >
          <p>
            Die aktive Speichersteuerung durch openWB basiert auf öffentlich zugänglichen Informationen zu den
            verschiedenen Speichersystemen. Diese können auch nicht vom Hersteller freigegebene Informationen
            beinhalten.<br />
            Fragen bezüglich der Gewährleistung und Hardwarekompatibilität sind vor der Nutzung mit dem Hersteller zu
            klären. openWB übernimmt keine Haftung für Schäden, welche aus der Nutzung der "aktiven Speichersteuerung"
            entstehen. Mit der Aktivierung der aktiven Speichersteuerung (Schalter unten) bestätigst du, dass du die
            Hinweise gelesen und verstanden hast und die Verantwortung für die Nutzung der aktiven Speichersteuerung
            übernimmst.
          </p>
        </openwb-base-alert>
        <openwb-base-button-group-input
          title="Speicher aktiv Steuern"
          :buttons="[
            { buttonValue: false, text: 'Nein', class: 'btn-outline-danger' },
            { buttonValue: true, text: 'Ja', class: 'btn-outline-success' },
          ]"
          :model-value="$store.state.mqtt['openWB/bat/config/bat_control_activated']"
          @update:model-value="updateState('openWB/bat/config/bat_control_activated', $event)"
        >
          <template
            v-if="$store.state.mqtt['openWB/bat/config/bat_control_activated']"
            #help
          >
            Speicher wird aktiv gesteuert. Grundlage ist die nachfolgende Konfiguration.
          </template>
          <template
            v-else
            #help
          >
            Speicher wird nicht aktiv gesteuert, sondern regelt eigenständig.<br />
            Es greifen die Regelparameter der Speicherbeachtung.
          </template>
        </openwb-base-button-group-input>
        <div
          v-if="$store.state.mqtt['openWB/bat/config/bat_control_activated'] === true"
          class="mb-3"
        >
          <openwb-base-heading class="mt-0"> Regelmodi der aktiven Speichersteuerung </openwb-base-heading>
          <openwb-base-alert subtype="info">
            Die aktive Speichersteuerung kann Speicherentladung begrenzen oder den Speicher zur Ladung zwingen. Die
            erlaubte Entladeleistung des Speichers (Speicherbeachtung PV) wird bei aktiver Speichersteuerung
            überschrieben, da Speicherentladung unter Umständen aktiv begrenzt wird.<br />
            Ob gesteuerte Verbraucher bei den folgenden Regelmodi zum Hausverbrauch zählen, hängt von der Einstellung
            "Im Hausverbrauch berücksichtigen?" des jeweiligen Verbrauchers bzw. des übergeordneten Zählers ab.
          </openwb-base-alert>
        </div>
        <div v-if="$store.state.mqtt['openWB/bat/config/bat_control_activated']">
          <openwb-base-card title="Aktiv steuerbare Speicher">
            <openwb-base-alert
              v-if="hasNonControllableBatteries"
              subtype="danger"
            >
              Es sind nicht steuerbare Speicher im System vorhanden. Solche Speicher führen gewöhnlich eigenständig eine
              Nullpunktausregelung durch, versuchen also Überschuss zu speichern (Einspeisung zu verhindern) und
              Netzbezug durch eigene Entladung zu vermeiden.<br />
              Ein solcher Speicher versucht ebenso aktiv gesteuerte Speicher auszugleichen.
            </openwb-base-alert>
            <div
              v-for="(batteryConfig, key) in controllableBatteryConfigs"
              :key="key"
              class="mb-3"
            >
              <openwb-base-card
                :title="batteryConfig.name + ' (ID: ' + batteryConfig.id + ')'"
                :collapsible="true"
                :collapsed="true"
                subtype="warning"
              >
                <template #header>
                  <font-awesome-icon
                    :icon="['fas', 'fa-car-battery']"
                    class="fa-border"
                    :style="{
                      backgroundColor: batteryConfig.color,
                      color: getContrastColor(batteryConfig.color),
                      '--fa-border-color': getContrastColor(batteryConfig.color),
                    }"
                  />
                  {{ batteryConfig.name }} (ID: {{ batteryConfig.id }})
                </template>
                <openwb-base-number-input
                  title="Maximale Entladeleistung"
                  :min="0.01"
                  :step="0.01"
                  unit="kW"
                  required
                  :model-value="
                    $store.state.mqtt['openWB/bat/' + batteryConfig.id + '/get/max_discharge_power'] / -1000
                  "
                  @update:model-value="
                    updateState('openWB/bat/' + batteryConfig.id + '/get/max_discharge_power', $event * -1000)
                  "
                />
                <openwb-base-number-input
                  title="Maximale Ladeleistung"
                  :min="0.01"
                  :step="0.01"
                  unit="kW"
                  required
                  :model-value="$store.state.mqtt['openWB/bat/' + batteryConfig.id + '/get/max_charge_power'] / 1000"
                  @update:model-value="
                    updateState('openWB/bat/' + batteryConfig.id + '/get/max_charge_power', $event * 1000)
                  "
                />
              </openwb-base-card>
            </div>
          </openwb-base-card>
          <div v-if="hasControllableBatteries">
            <openwb-base-range-input
              title="Untere Entladeschranke"
              :min="5"
              :max="100"
              :step="1"
              unit="%"
              required
              :model-value="$store.state.mqtt['openWB/bat/config/bat_control_min_soc']"
              @update:model-value="
                (updateState('openWB/bat/config/bat_control_min_soc', $event),
                updateState(
                  'openWB/bat/config/bat_control_max_soc',
                  $store.state.mqtt['openWB/bat/config/bat_control_min_soc'] <
                    $store.state.mqtt['openWB/bat/config/bat_control_max_soc']
                    ? $store.state.mqtt['openWB/bat/config/bat_control_max_soc']
                    : $event,
                ))
              "
            >
              <template #help>
                Speicher, welche durch die aktive Steuerung entladen werden, schalten unterhalb des eingestellten SoC
                auf "Eigenregelung", um mögliche Tiefentladung zu verhindern. Die aktive Ladung ist weiterhin möglich.
              </template>
            </openwb-base-range-input>
            <openwb-base-range-input
              title="Obere Ladeschranke"
              :min="5"
              :max="100"
              :step="1"
              unit="%"
              required
              :model-value="$store.state.mqtt['openWB/bat/config/bat_control_max_soc']"
              @update:model-value="
                (updateState('openWB/bat/config/bat_control_max_soc', $event),
                updateState(
                  'openWB/bat/config/bat_control_min_soc',
                  $store.state.mqtt['openWB/bat/config/bat_control_max_soc'] >
                    $store.state.mqtt['openWB/bat/config/bat_control_min_soc']
                    ? $store.state.mqtt['openWB/bat/config/bat_control_min_soc']
                    : $event,
                ))
              "
            >
              <template #help>
                Speicher, welche aktiv geladen werden, sperren oberhalb des eingestellten SoC die Entladung oder
                schalten auf Eigenregelung des Speichers.
              </template>
            </openwb-base-range-input>
            <openwb-base-button-group-input
              title="Regelbedingung"
              :buttons="[
                {
                  buttonValue: 'manual',
                  text: 'Manuell',
                },
                {
                  buttonValue: 'vehicle_charging',
                  text: 'Fahrzeugladung aktiv',
                },
                {
                  buttonValue: 'price_limit',
                  text: 'Preisgrenze',
                },
              ]"
              :model-value="$store.state.mqtt['openWB/bat/config/power_limit_condition']"
              @update:model-value="handlePowerLimitConditionChange"
            >
              <template #help>
                <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'manual'">
                  Der Speicher regelt direkt entsprechend der manuellen Einstellung.
                </div>
                <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'vehicle_charging'">
                  Der unten eingestellte Regelmodus wird angewendet, sobald ein oder mehrere Fahrzeuge laden oder
                  gesteuerte Verbraucher Leistung beziehen.
                </div>
                <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'price_limit'">
                  Regelung nach Preisgrenze bei variablen Strompreisen.
                </div>
              </template>
            </openwb-base-button-group-input>
            <hr />
            <div
              v-if="
                $store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'manual' ||
                $store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'vehicle_charging'
              "
            >
              <openwb-base-heading class="mt-0">
                {{
                  $store.state.mqtt["openWB/bat/config/power_limit_condition"] === "manual"
                    ? "Manuell"
                    : "Fahrzeugladung oder Verbraucherbetrieb aktiv"
                }}
              </openwb-base-heading>
              <openwb-base-button-group-input
                title="Speichersteuerung"
                :buttons="[
                  {
                    buttonValue: 'manual_disable',
                    text: 'Eigenregelung',
                    disabled: $store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'vehicle_charging',
                  },
                  {
                    buttonValue: 'manual_limit',
                    text: 'Regelmodus anwenden',
                  },
                  {
                    buttonValue: 'manual_charge',
                    text: 'Speicher aktiv laden',
                    disabled: $store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'vehicle_charging',
                  },
                ]"
                :model-value="$store.state.mqtt['openWB/bat/config/manual_mode']"
                @update:model-value="updateState('openWB/bat/config/manual_mode', $event)"
              >
                <template #help>
                  <div v-if="$store.state.mqtt['openWB/bat/config/manual_mode'] === 'manual_disable'">
                    Aktive Speichersteuerung deaktivieren (Eigenregelung des Speichers).
                  </div>
                  <div v-if="$store.state.mqtt['openWB/bat/config/manual_mode'] === 'manual_limit'">
                    Es wird der weiter unten konfigurierte Regelmodus angewendet.
                  </div>
                  <div v-if="$store.state.mqtt['openWB/bat/config/manual_mode'] === 'manual_charge'">
                    Alle Speicher werden mit ihrer eingestellten maximalen Ladeleistung beladen. Befinden sich die
                    Speicher über der oberen Ladeschranke wird der SoC gehalten.
                  </div>
                </template>
              </openwb-base-button-group-input>
              <openwb-base-button-group-input
                v-if="$store.state.mqtt['openWB/bat/config/manual_mode'] === 'manual_limit'"
                title="Regelmodus"
                :buttons="[
                  {
                    buttonValue: 'mode_no_discharge',
                    text: 'volle Entladesperre',
                  },
                  {
                    buttonValue: 'mode_discharge_home_consumption',
                    text: 'Nur Hausverbrauch entladen',
                  },
                  {
                    buttonValue: 'mode_charge_pv_production',
                    text: 'PV-Ertrag speichern',
                  },
                ]"
                :model-value="$store.state.mqtt['openWB/bat/config/power_limit_mode']"
                @update:model-value="updateState('openWB/bat/config/power_limit_mode', $event)"
              >
                <template #help>
                  <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_mode'] === 'mode_no_discharge'">
                    Die Speicherentladung wird komplett gesperrt! Fahrzeuge, gesteuerte Verbraucher und der übrige
                    Hausverbrauch werden durch Netzstrom und ggfs. vorhandenen PV-Überschuss versorgt.
                  </div>
                  <div
                    v-if="$store.state.mqtt['openWB/bat/config/power_limit_mode'] === 'mode_discharge_home_consumption'"
                  >
                    Es wird nur der Hausverbrauch durch den Speicher ausgeglichen. Die Speicherentladung in Fahrzeuge
                    wird komplett gesperrt! Fahrzeugladung, die nicht durch PV-Überschuss gedeckt werden kann, erzeugt
                    Netzbezug statt Speicherentladung. Kann die Entladung am Speicher nur komplett gesperrt werden,
                    verhält sich diese Einstellung wie "volle Entladesperre". Gesteuerte Verbraucher zählen zum
                    Hausverbrauch, sofern sie unter "Im Hausverbrauch berücksichtigen?" nicht auf "Nein" stehen.
                  </div>
                  <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_mode'] === 'mode_charge_pv_production'">
                    Fahrzeuge werden mit Netzstrom geladen, der Hausverbrauch wird durch PV gedeckt und überschüssiger
                    PV-Ertrag in den Speicher geladen. Ist der PV-Ertrag zu gering, wird der Hausverbrauch aus dem
                    Speicher gedeckt. Gesteuerte Verbraucher zählen zum Hausverbrauch, sofern sie unter "Im
                    Hausverbrauch berücksichtigen?" nicht auf "Nein" stehen.
                  </div>
                </template>
              </openwb-base-button-group-input>
            </div>
            <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_condition'] === 'price_limit'">
              <openwb-base-heading class="mt-0"> Preisgrenze (Variable Strompreise) </openwb-base-heading>
              <openwb-base-alert
                v-if="!$store.state.mqtt['openWB/optional/ep/controllable']"
                subtype="warning"
              >
                Bitte unter Konfiguration - Energiekosten einen dynamischen Strompreis-Anbieter, einen zeitabhängigen
                Tarif (HT/NT) oder zeitabhängige Netzentgelte konfigurieren. Ohne diese schaltet der Speicher auf
                Eigenregelung.
              </openwb-base-alert>
              <openwb-base-button-group-input
                title="Regelmodus nur bei niedrigem Strompreis anwenden"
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
                :model-value="$store.state.mqtt['openWB/bat/config/price_limit_activated']"
                @update:model-value="updateState('openWB/bat/config/price_limit_activated', $event)"
              >
                <template #help>
                  Ja: Bis zur Preisgrenze gilt der gewählte Regelmodus, darüber arbeitet der Speicher in Eigenregelung
                  und entlädt auch für Fahrzeuge und gesteuerte Verbraucher. Nein: Der Regelmodus wird nie angewendet.
                  Soll er bei jedem Preis gelten, eine sehr hohe Preisgrenze eintragen.
                </template>
              </openwb-base-button-group-input>
              <openwb-base-number-input
                title="Eigenregelung für Strompreise über"
                :step="0.001"
                :precision="3"
                unit="ct/kWh"
                required
                :model-value="$store.state.mqtt['openWB/bat/config/price_limit'] * 100000"
                @update:model-value="updateState('openWB/bat/config/price_limit', $event / 100000)"
              >
                <template #help> Über diesem Preis arbeitet der Speicher in Eigenregelung. </template>
              </openwb-base-number-input>
              <openwb-base-button-group-input
                title="Regelmodus (gilt bis zur Preisgrenze)"
                :buttons="[
                  {
                    buttonValue: 'mode_no_discharge',
                    text: 'volle Entladesperre',
                  },
                  {
                    buttonValue: 'mode_discharge_home_consumption',
                    text: 'Nur Hausverbrauch entladen',
                  },
                  {
                    buttonValue: 'mode_charge_pv_production',
                    text: 'PV-Ertrag speichern',
                  },
                ]"
                :model-value="$store.state.mqtt['openWB/bat/config/power_limit_mode']"
                @update:model-value="updateState('openWB/bat/config/power_limit_mode', $event)"
              >
                <template #help>
                  <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_mode'] === 'mode_no_discharge'">
                    Die Speicherentladung wird komplett gesperrt! Fahrzeuge, gesteuerte Verbraucher und der übrige
                    Hausverbrauch werden durch Netzstrom und ggfs. vorhandenen PV-Überschuss versorgt.
                  </div>
                  <div
                    v-if="$store.state.mqtt['openWB/bat/config/power_limit_mode'] === 'mode_discharge_home_consumption'"
                  >
                    Es wird nur der Hausverbrauch durch den Speicher ausgeglichen. Die Speicherentladung in Fahrzeuge
                    wird komplett gesperrt! Fahrzeugladung, die nicht durch PV-Überschuss gedeckt werden kann, erzeugt
                    Netzbezug statt Speicherentladung. Kann die Entladung am Speicher nur komplett gesperrt werden,
                    verhält sich diese Einstellung wie "volle Entladesperre". Gesteuerte Verbraucher zählen zum
                    Hausverbrauch, sofern sie unter "Im Hausverbrauch berücksichtigen?" nicht auf "Nein" stehen.
                  </div>
                  <div v-if="$store.state.mqtt['openWB/bat/config/power_limit_mode'] === 'mode_charge_pv_production'">
                    Fahrzeuge werden mit Netzstrom geladen, der Hausverbrauch wird durch PV gedeckt und überschüssiger
                    PV-Ertrag in den Speicher geladen. Ist der PV-Ertrag zu gering, wird der Hausverbrauch aus dem
                    Speicher gedeckt. Gesteuerte Verbraucher zählen zum Hausverbrauch, sofern sie unter "Im
                    Hausverbrauch berücksichtigen?" nicht auf "Nein" stehen.
                  </div>
                </template>
              </openwb-base-button-group-input>
              <openwb-base-button-group-input
                title="Speicher bei niedrigem Strompreis aktiv laden"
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
                :model-value="$store.state.mqtt['openWB/bat/config/price_charge_activated']"
                @update:model-value="updateState('openWB/bat/config/price_charge_activated', $event)"
              >
                <template #help>
                  Fällt der variable Strompreis unter diesen Wert werden alle Speicher mit ihrer eingestellten maximalen
                  Ladeleistung beladen. Befinden sich die Speicher über der oberen Ladeschranke wird der SoC gehalten.
                  Gilt unabhängig vom Schalter oben.
                </template>
              </openwb-base-button-group-input>
              <openwb-base-number-input
                title="Speicher aktiv laden für Strompreise unter"
                :step="0.001"
                :precision="3"
                unit="ct/kWh"
                required
                :model-value="$store.state.mqtt['openWB/bat/config/charge_limit'] * 100000"
                @update:model-value="updateState('openWB/bat/config/charge_limit', $event / 100000)"
              />
            </div>
            <div v-if="batteryBehaviorDescription.length">
              <openwb-base-heading class="mt-2"> Beschreibung des Verhaltens </openwb-base-heading>
              <openwb-base-alert subtype="info">
                <div
                  v-for="(line, index) in batteryBehaviorDescription"
                  :key="index"
                >
                  {{ line }}
                </div>
              </openwb-base-alert>
            </div>
          </div>
          <div v-else>
            <openwb-base-alert subtype="info">
              Die Speicherentladung kann nicht aktiv gesteuert werden, da die Entladeleistung nicht an den/die
              konfigurierten Speicher übergeben werden kann.
            </openwb-base-alert>
          </div>
        </div>
      </openwb-base-card>
      <openwb-base-submit-buttons
        form-name="batteryConfigForm"
        @save="$emit('save', mqttTopicsToPublish)"
        @reset="$emit('reset')"
        @defaults="$emit('defaults')"
      />
    </form>
  </div>
</template>

<script>
import ComponentState from "../components/mixins/ComponentState.vue";

import { library } from "@fortawesome/fontawesome-svg-core";
import {
  faCarBattery as fasCarBattery,
  faCarSide as fasCarSide,
  faPlug as fasPlug,
  faBatteryHalf as fasBatteryHalf,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

library.add(fasCarBattery, fasCarSide, fasPlug, fasBatteryHalf);

export default {
  name: "OpenwbActiveBatControlConfigurationView",
  components: {
    FontAwesomeIcon,
  },
  mixins: [ComponentState],
  emits: ["save", "reset", "defaults"],
  data() {
    return {
      mqttTopics: [
        { topic: "openWB/bat/+/get/max_charge_power", writeable: true },
        { topic: "openWB/bat/+/get/max_discharge_power", writeable: true },
        { topic: "openWB/bat/+/get/power_limit_controllable", writeable: false },
        { topic: "openWB/bat/config/bat_control_activated", writeable: true },
        { topic: "openWB/bat/config/bat_control_max_soc", writeable: true },
        { topic: "openWB/bat/config/bat_control_min_soc", writeable: true },
        { topic: "openWB/bat/config/charge_limit", writeable: true },
        { topic: "openWB/bat/config/manual_mode", writeable: true },
        { topic: "openWB/bat/config/power_limit_condition", writeable: true },
        { topic: "openWB/bat/config/power_limit_mode", writeable: true },
        { topic: "openWB/bat/config/price_charge_activated", writeable: true },
        { topic: "openWB/bat/config/price_limit", writeable: true },
        { topic: "openWB/bat/config/price_limit_activated", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/max_soc", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/min_soc", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/mode", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/power_discharge", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/power_discharge_active", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/power_reserve", writeable: true },
        { topic: "openWB/general/chargemode_config/bat/power_reserve_active", writeable: true },
        { topic: "openWB/general/extern", writeable: false },
        { topic: "openWB/optional/ep/controllable", writeable: false },
        { topic: "openWB/system/device/+/component/+/config", writeable: false },
      ],
    };
  },
  computed: {
    batMode: {
      get() {
        return this.$store.state.mqtt["openWB/general/chargemode_config/bat/mode"];
      },
      set(newMode) {
        this.updateState("openWB/general/chargemode_config/bat/mode", newMode);
      },
    },
    numBatteriesInstalled() {
      return Object.keys(this.batteryConfigs).length;
    },
    batteryConfigs() {
      if (this.$store.state.mqtt["openWB/general/extern"] === true) {
        return {};
      }
      return this.filterComponentsByType(this.getWildcardTopics("openWB/system/device/+/component/+/config"), "bat");
    },
    controllableBatteryConfigs() {
      if (this.$store.state.mqtt["openWB/general/extern"] === true) {
        return {};
      }
      return Object.keys(this.batteryConfigs)
        .filter((key) => {
          const id = this.batteryConfigs[key].id;
          return this.$store.state.mqtt[`openWB/bat/${id}/get/power_limit_controllable`] === true;
        })
        .reduce((obj, key) => {
          return {
            ...obj,
            [key]: this.batteryConfigs[key],
          };
        }, {});
    },
    hasNonControllableBatteries() {
      if (this.$store.state.mqtt["openWB/general/extern"] === true) {
        return false;
      }
      return Object.keys(this.batteryConfigs).some((key) => {
        const id = this.batteryConfigs[key].id;
        const value = this.$store.state.mqtt[`openWB/bat/${id}/get/power_limit_controllable`];
        return value === false;
      });
    },
    hasControllableBatteries() {
      return Object.keys(this.controllableBatteryConfigs).length > 0;
    },
    priceLimitUpper() {
      return this.formatPrice(this.$store.state.mqtt["openWB/bat/config/price_limit"]);
    },
    priceLimitLower() {
      return this.formatPrice(this.$store.state.mqtt["openWB/bat/config/charge_limit"]);
    },
    batteryBehaviorDescription() {
      const condition = this.$store.state.mqtt["openWB/bat/config/power_limit_condition"];
      const mode = this.$store.state.mqtt["openWB/bat/config/power_limit_mode"];
      const controlMode = this.$store.state.mqtt["openWB/bat/config/manual_mode"];
      const lines = [];
      // Condition
      if (condition === "manual") {
        lines.push("Die Konfiguration wird dauerhaft angewendet.");
      }
      if (condition === "vehicle_charging") {
        lines.push(
          "Die Konfiguration wird angewendet, sobald ein Fahrzeug lädt oder ein gesteuerter Verbraucher Leistung bezieht.",
        );
      }
      let modeApplies = controlMode === "manual_limit";
      if (condition === "price_limit") {
        const upper = this.$store.state.mqtt["openWB/bat/config/price_limit"];
        const lower = this.$store.state.mqtt["openWB/bat/config/charge_limit"];
        const limitActive = this.$store.state.mqtt["openWB/bat/config/price_limit_activated"];
        const chargeActive = this.$store.state.mqtt["openWB/bat/config/price_charge_activated"];
        // Aktives Laden wird zuerst geprüft und hat Vorrang vor dem Regelmodus
        const modeReachable = limitActive && !(chargeActive && lower >= upper);
        const priceControllable = this.$store.state.mqtt["openWB/optional/ep/controllable"];
        modeApplies = priceControllable && modeReachable;
        if (!priceControllable) {
          lines.push("Ohne steuerbaren Strompreis arbeitet der Speicher in Eigenregelung.");
        } else if (!limitActive && !chargeActive) {
          lines.push("Die Preisgrenzen sind nicht aktiv, der Speicher arbeitet in Eigenregelung.");
        } else if (chargeActive && modeReachable) {
          lines.push(
            `Unter ${this.priceLimitLower} ct/kWh wird der Speicher aktiv geladen, bis ${this.priceLimitUpper} ct/kWh gilt der Regelmodus, darüber arbeitet der Speicher in Eigenregelung.`,
          );
        } else if (chargeActive) {
          lines.push(
            `Bis ${this.priceLimitLower} ct/kWh wird der Speicher aktiv geladen, darüber arbeitet er in Eigenregelung.`,
          );
          if (limitActive) {
            lines.push(
              "Der Regelmodus greift nie, weil die Grenze zum aktiven Laden nicht unter der Preisgrenze liegt.",
            );
          }
        } else {
          lines.push(
            `Bis ${this.priceLimitUpper} ct/kWh gilt der Regelmodus, darüber arbeitet der Speicher in Eigenregelung.`,
          );
        }
      }
      // Storage control
      if (condition === "manual" || condition === "vehicle_charging") {
        if (controlMode === "manual_disable") {
          lines.push("Der Speicher arbeitet in Eigenregelung.");
        }
        if (controlMode === "manual_limit") {
          lines.push("Der konfigurierte Regelmodus wird angewendet.");
        }
        if (controlMode === "manual_charge") {
          lines.push("Der Speicher wird aktiv geladen.");
        }
      }
      // Mode
      if (modeApplies) {
        if (mode === "mode_no_discharge") {
          lines.push(
            "Die Speicherentladung ist vollständig gesperrt. Alle Verbraucher werden durch Netz oder PV versorgt.",
          );
        }
        if (mode === "mode_discharge_home_consumption") {
          lines.push(
            "Der Speicher versorgt ausschließlich den Hausverbrauch. Fahrzeugladung erfolgt nicht aus dem Speicher.",
          );
        }
        if (mode === "mode_charge_pv_production") {
          lines.push(
            "Überschüssiger PV-Ertrag wird im Speicher gespeichert. Ist der PV-Ertrag zu gering, deckt der Speicher den Hausverbrauch. Fahrzeuge werden aus dem Netz versorgt.",
          );
        }
      }
      return lines;
    },
  },
  methods: {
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
    handlePowerLimitConditionChange(value) {
      this.updateState("openWB/bat/config/power_limit_condition", value);
      if (value === "vehicle_charging") {
        this.updateState("openWB/bat/config/manual_mode", "manual_limit");
      }
    },
    formatPrice(value) {
      return ((value || 0) * 100000).toLocaleString(undefined, { minimumFractionDigits: 3, maximumFractionDigits: 3 });
    },
  },
};
</script>
