<template>
  <!-- modal dialogs -->
  <openwb-base-modal-dialog
    :show="showConsumerRemoveModal"
    title="Verbraucher löschen"
    subtype="danger"
    :buttons="[{ text: 'Löschen', event: 'confirm', subtype: 'danger' }]"
    @modal-result="removeConsumer"
  >
    Willst Du den Verbraucher "{{ modalConsumerName }}" wirklich entfernen? Dieser Vorgang kann nicht rückgängig gemacht
    werden!
  </openwb-base-modal-dialog>
  <!-- main content -->
  <div class="consumerConfig">
    <openwb-base-alert subtype="info">
      Das Einschalten der Verbraucher richtet sich nach der Rangfolge in der Prioritäten-Steuerung (Geräte werden von
      oben nach unten geschaltet) und der Mindestleistung des jeweiligen Geräts: Bei geringem Überschuss wird das erste
      Gerät in der Liste geschaltet, dessen Mindestleistung erreicht ist. Die Rangfolge lässt sich unter
      <router-link to="/LoadManagementConfiguration"> Lastmanagement </router-link>
      anpassen. Angesteuert werden können Geräte mit einer Leistungsaufnahme von mehr als 35W pro Phase. Leistungen
      darunter werden als Standby gezählt.
    </openwb-base-alert>
    <form name="consumerConfigForm">
      <openwb-base-card title="Verbraucher">
        <div v-if="$store.state.mqtt['openWB/general/extern'] === true">
          <openwb-base-alert subtype="info">
            Diese Einstellungen sind nicht verfügbar, solange sich diese openWB im Steuerungsmodus "secondary" befindet.
          </openwb-base-alert>
        </div>
        <div v-else>
          <!-- legacy SmartHome switch -->
          <openwb-base-button-group-input
            title="SmartHome (veraltet)"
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
            :model-value="$store.state.mqtt['openWB/general/legacy_smarthome_active']"
            @update:model-value="updateState('openWB/general/legacy_smarthome_active', $event)"
          >
            <template #help>
              Aktiviert die bisherige, eigenständige SmartHome-Steuerung (Geräte über
              "openWB/LegacySmartHome/..."-Topics). Wer keine solchen Geräte eingerichtet hat, kann sie hier
              deaktivieren.
            </template>
          </openwb-base-button-group-input>
          <openwb-base-alert
            v-if="$store.state.mqtt['openWB/general/legacy_smarthome_active'] === true"
            subtype="warning"
          >
            Die alte SmartHome-Steuerung ist aktiv. Die Verbrauchersteuerung auf dieser Seite ist ihr Nachfolger.
            Bestehende SmartHome-Geräte funktionieren weiterhin; beim Umstieg sollte jedes Gerät aber nur in einem der
            beiden Systeme eingerichtet sein, da eine gleichzeitige Steuerung zu unerwünschtem Schaltverhalten führen
            kann. Sind alle Geräte umgezogen, kann das bisherige SmartHome hier abgeschaltet werden.
          </openwb-base-alert>
          <hr />
          <!-- Individual Consumer cards -->
          <openwb-base-card
            v-for="(installedConsumer, installedConsumerKey) in installedConsumers"
            :key="installedConsumerKey"
            :collapsible="true"
            :collapsed="true"
            subtype="purple"
          >
            <template #header>
              <font-awesome-icon
                :icon="['fas', 'plug']"
                class="fa-border"
                :style="{
                  backgroundColor: installedConsumer.color,
                  color: getContrastColor(installedConsumer.color),
                  '--fa-border-color': getContrastColor(installedConsumer.color),
                }"
              />
              {{ installedConsumer?.name }}
            </template>
            <template #actions="slotProps">
              <openwb-base-avatar
                v-if="!slotProps.collapsed"
                class="bg-danger clickable"
                @click="removeConsumerModal(installedConsumer?.id, installedConsumer?.name, $event)"
              >
                <font-awesome-icon :icon="['fas', 'trash']" />
              </openwb-base-avatar>
            </template>
            <openwb-base-text-input
              title="Bezeichnung"
              subtype="text"
              :model-value="installedConsumer?.name"
              @update:model-value="updateState(installedConsumerKey, $event, 'name')"
            >
              <template #append>
                <openwb-base-color-picker
                  class="p-1"
                  :model-value="installedConsumer.color"
                  :default-color="consumerDefaultColor"
                  @update:model-value="updateState(installedConsumerKey, $event, 'color')"
                />
              </template>
            </openwb-base-text-input>
            <openwb-base-text-input
              title="Hersteller"
              subtype="text"
              :model-value="installedConsumer.info?.manufacturer"
              @update:model-value="updateState(installedConsumerKey, $event, 'info.manufacturer')"
            >
              <template #help> Optional: zusätzliche Information für den Systembericht. </template>
            </openwb-base-text-input>
            <openwb-base-text-input
              title="Modell"
              subtype="text"
              :model-value="installedConsumer.info?.model"
              @update:model-value="updateState(installedConsumerKey, $event, 'info.model')"
            >
              <template #help> Optional: zusätzliche Information für den Systembericht. </template>
            </openwb-base-text-input>

            <hr />

            <openwb-consumer-config-proxy
              :consumer="installedConsumer"
              @update:configuration="consumerDeviceConfiguration(installedConsumer, $event)"
            />
            <hr />
            <openwb-base-heading> Verwendung Optionen </openwb-base-heading>
            <openwb-base-button-group-input
              v-if="['mqtt', 'wallbox_socket'].includes(installedConsumer.type)"
              title="Per RFID freischalten"
              :buttons="[
                { buttonValue: false, text: 'Nein', class: 'btn-outline-danger' },
                {
                  buttonValue: true,
                  text: 'Ja',
                  class: 'btn-outline-success',
                  disabled: hasExtraMeter(installedConsumer.id),
                },
              ]"
              :model-value="installedConsumer.config?.rfid_enabled ?? false"
              @update:model-value="
                updateState(`openWB/consumer/${installedConsumer.id}/config`, $event, 'rfid_enabled')
              "
            >
              <template #help>
                Die ID-Tags und das automatische Zurücksetzen werden unter
                <router-link to="/IdentificationConfiguration">Identifikation</router-link> eingerichtet. Dafür muss die
                Identifikation aktiviert sein.
              </template>
            </openwb-base-button-group-input>
            <openwb-base-alert
              v-if="['mqtt', 'wallbox_socket'].includes(installedConsumer.type) && hasExtraMeter(installedConsumer.id)"
              subtype="info"
            >
              RFID-Freischaltung kann nicht aktiviert werden, solange ein separater Zähler zugeordnet ist. Bitte zuerst
              die Zuordnung unter „Separate Leistungsmessung“ entfernen.
            </openwb-base-alert>
            <openwb-base-select-input
              title="Verwendung"
              not-selected="Bitte auswählen"
              :options="getUsageOptions(installedConsumer)"
              :model-value="installedConsumer.consumerUsage?.type"
              @update:model-value="updateUsage(installedConsumer.id, $event, 'type')"
            >
            </openwb-base-select-input>
            <openwb-base-alert subtype="info">
              <span v-if="installedConsumer.consumerUsage?.type === 'meter_only'">
                <ul class="mb-0">
                  <li>Es werden nur Messwerte erfasst.</li>
                </ul>
              </span>
              <span v-else-if="installedConsumer.consumerUsage?.type === 'suspendable_onoff'">
                <ul class="mb-0">
                  <li>Steuerung über Ein/Aus-Signale und Geräte mit SG-Ready-Kontakt</li>
                  <li>Unterbrechung im laufenden Betrieb möglich</li>
                  <li>Wärmepumpen, die durch die openWB gesteuert werden sollen (wie im SmartHome)</li>
                </ul>
              </span>
              <span v-else-if="installedConsumer.consumerUsage?.type === 'suspendable_tunable'">
                <ul class="mb-0">
                  <li>Steuerung durch Vorgabe einer Sollleistung</li>
                  <li>Unterbrechung im laufenden Betrieb möglich</li>
                </ul>
              </span>
              <span v-else-if="installedConsumer.consumerUsage?.type === 'continuous'">
                <ul class="mb-0">
                  <li>Steuerung über Ein/Aus-Signale</li>
                  <li>Laufende Programme sollen nicht unterbrochen werden, z. B. Spülmaschine oder Trockner</li>
                </ul>
              </span>
              <span v-else-if="installedConsumer.consumerUsage?.type === 'self_controlled'">
                <ul class="mb-0">
                  <li>Die Wärmepumpe übernimmt die Steuerung selbst.</li>
                  <li>openWB sendet Regelparameter an die Wärmepumpe, wie zB EVU- und PV-Leistung</li>
                  <li>Zwei unabhängige Regelsysteme können zu Schwingungen und unerwünschten Effekten führen.</li>
                </ul>
              </span>
              <span v-else>
                <ul class="mb-0">
                  <li>Bitte zuerst einen Verwendungstyp auswählen.</li>
                </ul>
              </span>
            </openwb-base-alert>
            <hr />
            <openwb-base-heading> Elektrischer Anschluss </openwb-base-heading>
            <openwb-base-button-group-input
              title="Anzahl angeschlossener Phasen"
              :buttons="[
                { buttonValue: 1, text: '1' },
                { buttonValue: 2, text: '2' },
                { buttonValue: 3, text: '3' },
              ]"
              :model-value="installedConsumer.config?.connected_phases"
              @update:model-value="
                updateState(`openWB/consumer/${installedConsumer.id}/config`, $event, 'connected_phases')
              "
            />
            <openwb-base-button-group-input
              title="Phase 1 des Verbraucheranschlusses"
              :buttons="[
                { buttonValue: 1, text: 'EVU L1' },
                { buttonValue: 2, text: 'EVU L2' },
                { buttonValue: 3, text: 'EVU L3' },
              ]"
              :model-value="installedConsumer?.config?.phase_1"
              @update:model-value="updateState(`openWB/consumer/${installedConsumer.id}/config`, $event, 'phase_1')"
            >
            </openwb-base-button-group-input>
            <openwb-base-button-group-input
              v-if="hasIntegratedCounter[installedConsumer.id] || hasExtraMeter(installedConsumer.id)"
              title="Im Hausverbrauch berücksichtigen?"
              :buttons="[
                { buttonValue: 'home_consumption', text: 'Ja', class: 'btn-outline-success' },
                { buttonValue: 'auto_home_consumption', text: 'Automatisch', class: 'btn-outline-info' },
                { buttonValue: 'no_home_consumption', text: 'Nein', class: 'btn-outline-danger' },
              ]"
              :model-value="installedConsumer?.config?.is_home_consumption_consumer ?? 'auto_home_consumption'"
              @update:model-value="
                updateState(`openWB/consumer/${installedConsumer.id}/config`, $event, 'is_home_consumption_consumer')
              "
            >
              <template #help>
                Ja: Der Verbrauch wird zum Hausverbrauch gezählt. Nein: Der Verbrauch wird getrennt vom Hausverbrauch
                erfasst. Automatisch: Der Verbraucher übernimmt die Einstellung des übergeordneten Zählers. Diese
                Auswahl ändert die Zuordnung zum Hausverbrauch, nicht die Berücksichtigung im Lastmanagement.
              </template>
            </openwb-base-button-group-input>
            <openwb-base-number-input
              title="Maximale Leistung"
              unit="W"
              :min="1"
              :model-value="installedConsumer?.config?.max_power"
              @update:model-value="updateState(`openWB/consumer/${installedConsumer.id}/config`, $event, 'max_power')"
            >
              <template #help>
                Maximale Leistungsaufnahme des Geräts.
                <span v-if="installedConsumer.consumerUsage?.type === 'suspendable_tunable'">
                  Wird im Sofort-, Zeit- und Eco-Betrieb (bei günstigem Preis) als Sollleistung verwendet.
                </span>
                <span v-else-if="showModeSettings(installedConsumer)">
                  Wird im Sofort-, Zeit- und Eco-Betrieb (bei günstigem Preis) als Sollleistung verwendet. Im PV- und
                  Eco-Betrieb wird das Gerät nur eingeschaltet, wenn mindestens diese Leistung als Überschuss verfügbar
                  ist.</span
                >
                Die maximale Leistung wird außerdem zur Plausibilitätsprüfung der Messwerte (Peak-Filter) verwendet.
              </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              v-if="showMinPower(installedConsumer)"
              title="Minimale Leistung"
              unit="W"
              :min="0"
              :step="5"
              :model-value="installedConsumer.config?.min_power"
              @update:model-value="updateState(`openWB/consumer/${installedConsumer.id}/config`, $event, 'min_power')"
            >
              <template #help>
                Mindestleistung, die das Gerät zum Betrieb benötigt. Im PV- und Eco-Betrieb wird das Gerät nur
                eingeschaltet, wenn mindestens diese Leistung als Überschuss verfügbar ist.
              </template>
            </openwb-base-number-input>
            <openwb-base-number-input
              v-if="showModeSettings(installedConsumer)"
              :title="
                installedConsumer.consumerUsage?.type === 'continuous'
                  ? 'Minimale Programmdauer (vom längsten Programm)'
                  : 'Minimales Regelintervall'
              "
              unit="min"
              :min="0"
              :step="0.1"
              :model-value="
                installedConsumer.config?.min_interval != null
                  ? parseFloat((installedConsumer.config.min_interval / 60).toFixed(2))
                  : null
              "
              @update:model-value="
                updateState(
                  `openWB/consumer/${installedConsumer.id}/config`,
                  parseFloat(($event * 60).toFixed(0)),
                  'min_interval',
                )
              "
            >
              <template #help>
                <span v-if="installedConsumer.consumerUsage?.type === 'continuous'">
                  Mindestlaufzeit, die der Verbraucher nach dem Einschalten eingeschaltet bleibt. Auf die Dauer des
                  längsten Programms einstellen, damit ein gestartetes Programm vollständig durchlaufen kann.
                </span>
                <span v-else>
                  Mindestzeit, die der Verbraucher in einem Schaltzustand bleibt, bevor neu geregelt wird. Träge Geräte
                  (z. B. Wärmepumpen) reagieren langsam und benötigen hier größere Werte.
                </span>
              </template>
            </openwb-base-number-input>
            <template v-if="showModeSettings(installedConsumer)">
              <hr />
              <openwb-base-heading> Betriebsmodus </openwb-base-heading>
              <openwb-base-button-group-input
                title="Betriebsmodus"
                :buttons="[
                  { buttonValue: 'instant_charging', text: 'Sofort', class: 'btn-outline-danger' },
                  { buttonValue: 'pv_charging', text: 'PV', class: 'btn-outline-success' },
                  { buttonValue: 'scheduled_charging', text: 'Ziel', class: 'btn-outline-primary' },
                  { buttonValue: 'eco_charging', text: 'Eco', class: 'btn-outline-secondary' },
                  { buttonValue: 'stop', text: 'Stop', class: 'btn-outline-dark' },
                ]"
                :model-value="installedConsumer.consumerUsage.chargemode"
                @update:model-value="updateUsage(installedConsumer.id, $event, 'chargemode')"
                @button-click="openActiveModeCard(installedConsumer.id, $event)"
              >
                <template #help>
                  Sofort = dauerhaft an, Stop = dauerhaft aus. PV, Eco und Ziel schalten den Verbraucher nach
                  Überschuss, Strompreis bzw. Zeitplan.
                </template>
              </openwb-base-button-group-input>
              <hr />
              <openwb-base-heading> Betriebsmodus umstellen </openwb-base-heading>
              <openwb-base-button-group-input
                title="Betriebsmodus automatisch umstellen"
                :buttons="[
                  { buttonValue: false, text: 'Nein', class: 'btn-outline-danger' },
                  { buttonValue: true, text: 'Ja', class: 'btn-outline-success' },
                ]"
                :model-value="isResetModeEnabled(installedConsumer)"
                @update:model-value="setResetEnabled(installedConsumer, $event)"
              >
                <template #help>
                  Schaltet den Verbraucher automatisch zum eingestellten Termin in den unter "Zielmodus" ausgewählten
                  Betriebsmodus um.
                </template>
              </openwb-base-button-group-input>
              <template v-if="isResetModeEnabled(installedConsumer)">
                <openwb-base-text-input
                  title="Uhrzeit"
                  subtype="time"
                  :model-value="getResetTime(installedConsumer)"
                  @update:model-value="setResetTime(installedConsumer, $event)"
                />
                <openwb-base-button-group-input
                  title="Wiederholung"
                  :buttons="[
                    { buttonValue: 'once', text: 'Einmalig', class: 'btn-outline-info' },
                    { buttonValue: 'daily', text: 'Täglich', class: 'btn-outline-info' },
                    { buttonValue: 'weekly', text: 'Wöchentlich', class: 'btn-outline-info' },
                  ]"
                  :model-value="currentResetMode(installedConsumer)"
                  @update:model-value="setResetMode(installedConsumer, $event)"
                />
                <openwb-base-text-input
                  v-if="currentResetMode(installedConsumer) === 'once'"
                  title="Datum"
                  subtype="date"
                  :model-value="getResetOnceDate(installedConsumer)"
                  @update:model-value="setResetOnceDate(installedConsumer, $event)"
                />
                <div v-if="currentResetMode(installedConsumer) === 'weekly'">
                  <openwb-base-button-group-input
                    v-for="(day, dayIndex) in weekdays"
                    :key="dayIndex"
                    :title="day"
                    :buttons="[
                      { buttonValue: false, text: 'Aus', class: 'btn-outline-danger' },
                      { buttonValue: true, text: 'An', class: 'btn-outline-success' },
                    ]"
                    :model-value="getResetWeeklyDay(installedConsumer, dayIndex)"
                    @update:model-value="setResetWeeklyDay(installedConsumer, dayIndex, $event)"
                  />
                </div>
                <openwb-base-button-group-input
                  title="Zielmodus"
                  :buttons="[
                    { buttonValue: 'instant_charging', text: 'Sofort', class: 'btn-outline-danger' },
                    { buttonValue: 'pv_charging', text: 'PV', class: 'btn-outline-success' },
                    { buttonValue: 'scheduled_charging', text: 'Ziel', class: 'btn-outline-primary' },
                    { buttonValue: 'eco_charging', text: 'Eco', class: 'btn-outline-secondary' },
                    { buttonValue: 'stop', text: 'Stop', class: 'btn-outline-dark' },
                  ]"
                  :model-value="installedConsumer.consumerUsage.reset_chargemode?.chargemode"
                  @update:model-value="updateUsage(installedConsumer.id, $event, 'reset_chargemode.chargemode')"
                >
                  <template #help> Der Modus, auf den der Verbraucher umgestellt wird. </template>
                </openwb-base-button-group-input>
              </template>
              <hr />
              <openwb-base-button-group-input
                title="Anlauferkennung"
                :buttons="[
                  { buttonValue: true, text: 'Ja', class: 'btn-outline-success' },
                  { buttonValue: false, text: 'Nein', class: 'btn-outline-danger' },
                ]"
                :model-value="installedConsumer.consumerUsage.wait_for_start_active"
                @update:model-value="updateUsage(installedConsumer.id, $event, 'wait_for_start_active')"
              >
                <template #help>
                  Die Anlauferkennung ist in den Betriebsmodi PV, Eco und Ziel aktiv und wird bei Ablauf eines
                  Zielplans, beim Tageswechsel sowie beim Ändern des Betriebsmodus zurückgesetzt.<br />
                  Das Gerät wird eingeschaltet, um seine Startsequenz (z. B. Befüllen, Türverriegelung) abzuwarten.
                  Sobald die Leistungsaufnahme 35W pro Phase bzw. die konfigurierte Mindestleistung übersteigt, wird das
                  Gerät als aktiv erkannt, abgeschaltet und es übernimmt der gewählte Betriebsmodus. So kann z. B. eine
                  Waschmaschine morgens befüllt werden und läuft erst an, wenn genug Überschuss vorhanden ist. Für
                  Geräte ohne Anlaufsequenz (z. B. Wärmepumpen) deaktivieren.
                </template>
              </openwb-base-button-group-input>
              <hr />
              <openwb-base-card
                :ref="`card-${installedConsumer.id}-instant_charging`"
                :collapsible="true"
                :collapsed="installedConsumer.consumerUsage.chargemode !== 'instant_charging'"
                title="Sofort"
                subtype="secondary"
              >
                <openwb-base-alert
                  v-if="installedConsumer.consumerUsage.type === 'suspendable_tunable'"
                  subtype="info"
                >
                  Das Gerät wird sofort mit maximaler Leistung eingeschaltet.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else
                  subtype="info"
                >
                  Das Gerät wird sofort eingeschaltet.
                </openwb-base-alert>
              </openwb-base-card>
              <openwb-base-card
                :ref="`card-${installedConsumer.id}-pv_charging`"
                :collapsible="true"
                :collapsed="installedConsumer.consumerUsage.chargemode !== 'pv_charging'"
                title="PV"
                subtype="secondary"
              >
                <openwb-base-alert
                  v-if="installedConsumer.consumerUsage.type === 'suspendable_onoff'"
                  subtype="info"
                >
                  Das Gerät wird eingeschaltet, wenn die maximale Leistung für die Dauer der Einschaltverzögerung
                  überschritten wurde. Das Gerät wird frühestens wieder ausgeschaltet, wenn die minimale Betriebsdauer
                  erreicht wurde, um sicherzustellen, dass das Programm vollständig durchlaufen kann.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else-if="installedConsumer.consumerUsage.type === 'suspendable_tunable'"
                  subtype="info"
                >
                  Das Gerät wird eingeschaltet, wenn die minimale Leistung für die Dauer der Einschaltverzögerung
                  überschritten wurde und bei ausreichend Überschuss hoch geregelt.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else
                  subtype="info"
                >
                  Das Gerät wird eingeschaltet, wenn die maximale Leistung für die Dauer der Einschaltverzögerung
                  überschritten wurde.
                </openwb-base-alert>
              </openwb-base-card>
              <openwb-base-card
                :ref="`card-${installedConsumer.id}-scheduled_charging`"
                :collapsible="true"
                :collapsed="installedConsumer.consumerUsage.chargemode !== 'scheduled_charging'"
                title="Ziel"
                subtype="secondary"
              >
                <openwb-base-alert
                  v-if="installedConsumer.consumerUsage.type === 'suspendable_onoff'"
                  subtype="info"
                >
                  Wenn der Preis vorher günstig ist oder genug Überschuss da ist, wird vorher gestartet, sonst so, dass
                  die Mindestlaufzeit erreicht wird.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else-if="installedConsumer.consumerUsage.type === 'suspendable_tunable'"
                  subtype="info"
                >
                  Wenn der Preis vorher günstig ist oder genug Überschuss da ist, wird vorher gestartet, sonst mit
                  maximaler Stromstärke, sodass die Mindestlaufzeit erreicht wird.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else
                  subtype="info"
                >
                  Jeder Plan führt einen Programm-Durchlauf des Geräts durch. Wenn der Preis vorher günstig ist oder
                  genug Überschuss da ist, wird vorher gestartet, sonst zu angegebenen Uhrzeit.
                </openwb-base-alert>
                <hr />
                <openwb-base-heading>
                  Ziel-Pläne
                  <template #actions>
                    <openwb-base-avatar
                      class="bg-success clickable"
                      title="Neuen Zielladen-Plan hinzufügen"
                      @click.stop="
                        commandAfterSavingConsumerUsage(
                          'addConsumerSchedulePlan',
                          { consumer_id: installedConsumer.id },
                          true,
                        )
                      "
                    >
                      <font-awesome-icon :icon="['fas', 'plus']" />
                    </openwb-base-avatar>
                  </template>
                </openwb-base-heading>
                <openwb-base-alert
                  v-if="!installedConsumer.consumerUsage.scheduled_charging?.plans?.length"
                  subtype="info"
                >
                  Es wurde noch kein Zielplan angelegt.
                </openwb-base-alert>
                <consumer-scheduled-plan
                  v-for="(plan, planKey) in installedConsumer.consumerUsage.scheduled_charging?.plans ?? []"
                  :key="plan.id"
                  :model-value="plan"
                  :consumer-id="installedConsumer.id"
                  @update:model-value="updateUsage(installedConsumer.id, $event, `scheduled_charging.plans.${planKey}`)"
                  @send-command="commandAfterSavingConsumerUsage($event.command, $event.data, true)"
                />
              </openwb-base-card>
              <openwb-base-card
                :ref="`card-${installedConsumer.id}-eco_charging`"
                :collapsible="true"
                :collapsed="installedConsumer.consumerUsage.chargemode !== 'eco_charging'"
                title="Eco"
                subtype="secondary"
              >
                <openwb-base-alert
                  v-if="installedConsumer.consumerUsage.type === 'suspendable_onoff'"
                  subtype="info"
                >
                  Das Gerät wird eingeschaltet, wenn die maximale Leistung für die Dauer der Einschaltverzögerung
                  überschritten wurde oder der Preis unter die Strompreisgrenze fällt. Das Gerät wird frühestens wieder
                  ausgeschaltet, wenn die minimale Betriebsdauer erreicht wurde, um sicherzustellen, dass das Programm
                  vollständig durchlaufen kann.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else-if="installedConsumer.consumerUsage.type === 'suspendable_tunable'"
                  subtype="info"
                >
                  Das Gerät wird eingeschaltet, wenn die minimale Leistung für die Dauer der Einschaltverzögerung
                  überschritten wurde und bei ausreichend Überschuss hoch geregelt oder mit maximaler Leistung
                  eingeschaltet, wenn der Preis unter die Strompreisgrenze fällt.
                </openwb-base-alert>
                <openwb-base-alert
                  v-else
                  subtype="info"
                >
                  Das Gerät wird eingeschaltet, wenn die maximale Leistung für die Dauer der Einschaltverzögerung
                  überschritten wurde oder der Preis unter die Strompreisgrenze fällt.
                </openwb-base-alert>
                <openwb-base-number-input
                  title="Strompreisgrenze"
                  unit="ct/kWh"
                  :min="0"
                  :step="0.1"
                  :precision="2"
                  :model-value="installedConsumer.consumerUsage.eco_charging.price_limit * 100000"
                  @update:model-value="
                    updateUsage(
                      installedConsumer.id,
                      parseFloat(($event / 100000).toFixed(7)),
                      'eco_charging.price_limit',
                    )
                  "
                >
                  <template #help>
                    Eco schaltet den Verbraucher ein, sobald der variable Strompreis unter diesem Wert liegt. Dafür muss
                    ein Strompreis-Anbieter konfiguriert sein.
                  </template>
                </openwb-base-number-input>
                <openwb-base-alert
                  v-if="!$store.state.mqtt['openWB/optional/ep/controllable']"
                  class="mt-2"
                  subtype="warning"
                >
                  Bitte unter Konfiguration - Energiekosten einen dynamischen Strompreis-Anbieter, einen zeitabhängigen
                  Tarif (HT/NT) oder zeitabhängige Netzentgelte konfigurieren. Ohne diese wird das Gerät im Modus Eco
                  nur eingeschaltet, wenn Überschuss vorhanden ist.
                </openwb-base-alert>
              </openwb-base-card>
              <hr />
              <openwb-base-heading> Zeit-Pläne </openwb-base-heading>
              <openwb-base-button-group-input
                title="Zeit-Pläne aktiv"
                :buttons="[
                  { buttonValue: true, text: 'Ja', class: 'btn-outline-success' },
                  { buttonValue: false, text: 'Nein', class: 'btn-outline-danger' },
                ]"
                :model-value="installedConsumer.consumerUsage.time_charging.active"
                @update:model-value="updateUsage(installedConsumer.id, $event, 'time_charging.active')"
              >
                <template #help>
                  Zeit-Pläne ermöglichen den Betrieb innerhalb der festgelegten Zeitfenster, unabhängig vom oben
                  gewählten Betriebsmodus. Eine im Zeitplan konfigurierte Speicher-SoC-Bedingung muss dabei erfüllt
                  sein.
                </template>
              </openwb-base-button-group-input>
              <openwb-base-card
                :collapsible="true"
                :collapsed="true"
                subtype="secondary"
              >
                <template #header> Zeit-Pläne </template>
                <template #actions>
                  <openwb-base-avatar
                    class="bg-success clickable"
                    title="Neuen Zeitladen-Plan hinzufügen"
                    @click.stop="
                      commandAfterSavingConsumerUsage(
                        'addConsumerTimePlan',
                        { consumer_id: installedConsumer.id },
                        true,
                      )
                    "
                  >
                    <font-awesome-icon :icon="['fas', 'plus']" />
                  </openwb-base-avatar>
                </template>
                <openwb-base-alert
                  v-if="!installedConsumer.consumerUsage.time_charging.plans?.length"
                  subtype="info"
                >
                  Es wurde noch kein Zeit-Plan angelegt.
                </openwb-base-alert>
                <consumer-time-charging-plan
                  v-for="(plan, planKey) in installedConsumer.consumerUsage.time_charging.plans ?? []"
                  :key="plan.id"
                  :model-value="plan"
                  :consumer-id="installedConsumer.id"
                  @update:model-value="updateUsage(installedConsumer.id, $event, `time_charging.plans.${planKey}`)"
                  @send-command="commandAfterSavingConsumerUsage($event.command, $event.data, true)"
                />
              </openwb-base-card>
            </template>
            <hr />
            <openwb-base-heading> Integrierter Zähler </openwb-base-heading>
            <openwb-base-alert
              v-if="!hasIntegratedCounter[installedConsumer.id] && !hasExtraMeter(installedConsumer.id)"
              subtype="warning"
            >
              Der Verbraucher hat keinen integrierten Zähler und es ist kein separater Zähler verknüpft. Der Verbraucher
              wird anhand der eingegebenen minimalen Leistung geschaltet.
            </openwb-base-alert>
            <openwb-base-alert
              v-if="!hasIntegratedCounter[installedConsumer.id] && hasExtraMeter(installedConsumer.id)"
              subtype="info"
            >
              Dieser Verbraucher verfügt über keinen integrierten Zähler. Ein separater Zähler ist verknüpft.
            </openwb-base-alert>
            <openwb-base-alert
              v-if="hasIntegratedCounter[installedConsumer.id] && !hasExtraMeter(installedConsumer.id)"
              subtype="info"
            >
              Die Messwerte werden aus dem integrierten Zähler des Verbrauchers ausgelesen. Falls gewünscht, kann ein
              separater Zähler verknüpft werden, der die Messwerte des integrierten Zählers überschreibt.
            </openwb-base-alert>
            <openwb-base-alert
              v-if="hasIntegratedCounter[installedConsumer.id] && hasExtraMeter(installedConsumer.id)"
              subtype="info"
            >
              Ein separater Zähler ist verknüpft. Die Messwerte des integrierten Zählers werden durch die Werte des
              separaten Zählers überschrieben.
            </openwb-base-alert>
            <hr />
            <openwb-base-heading> Separate Leistungsmessung </openwb-base-heading>
            <openwb-base-alert subtype="info">
              <template v-if="installedConsumer.config?.rfid_enabled === true">
                Für separate Leistungsmessung zuerst RFID deaktivieren.
              </template>
              <template v-else>
                Lege den Zähler zuerst unter
                <router-link to="/HardwareInstallation">Geräte und Komponenten</router-link>
                an und verknüpfe ihn anschließend hier mit dem Verbraucher. Der EVU-Zähler, virtuelle Zähler sowie
                Zähler, die bereits einem anderen Verbraucher zugeordnet sind, stehen nicht zur Auswahl.
              </template>
            </openwb-base-alert>
            <openwb-base-select-input
              title="Zähler"
              :options="availableCounterOptions(installedConsumer.id)"
              :disabled="installedConsumer.config?.rfid_enabled === true"
              :model-value="getExtraMeter(installedConsumer.id) ?? null"
              @update:model-value="setExtraMeter(installedConsumer.id, $event)"
            >
              <template #help>
                Der ausgewählte Zähler überschreibt die Messwerte eines ggf. integrierten Zählers. Konfiguriert wird der
                Zähler unter "Geräte und Komponenten".
              </template>
            </openwb-base-select-input>
          </openwb-base-card>
          <hr v-if="Object.keys(installedConsumers).length > 0" />
          <openwb-base-select-input
            v-model="selectedVendor"
            title="Hersteller"
            not-selected="Bitte auswählen"
            :groups="vendorList"
          />
          <openwb-base-select-input
            v-model="consumerToAdd"
            title="Verfügbare Verbraucher"
            not-selected="Bitte auswählen"
            :disabled="selectedVendor === undefined"
            :options="consumerList"
            :model-value="consumerToAdd"
            :add-button="true"
            @update:model-value="consumerToAdd = $event"
            @input:add="addConsumer"
          >
            <template #help> Bitte einen Verbraucher auswählen, der hinzugefügt werden soll. </template>
          </openwb-base-select-input>
        </div>
      </openwb-base-card>
      <openwb-base-submit-buttons
        form-name="consumerConfigForm"
        @save="$emit('save', mqttTopicsToPublish)"
        @reset="$emit('reset')"
        @defaults="$emit('defaults')"
      />
    </form>
  </div>
</template>

<script>
import { library } from "@fortawesome/fontawesome-svg-core";
import { faPlug as fasPlug, faPlus as fasPlus, faTrash as fasTrash } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/vue-fontawesome";

library.add(fasPlug, fasPlus, fasTrash);
import ComponentState from "../components/mixins/ComponentState.vue";
import OpenwbConsumerConfigProxy from "../components/consumers/OpenwbConsumerConfigProxy.vue";
import ConsumerTimeChargingPlan from "../components/consumers/ConsumerTimeChargingPlan.vue";
import ConsumerScheduledPlan from "../components/consumers/ConsumerScheduledPlan.vue";

export default {
  name: "OpenwbConsumerConfigView",
  components: {
    FontAwesomeIcon,
    OpenwbConsumerConfigProxy,
    ConsumerTimeChargingPlan,
    ConsumerScheduledPlan,
  },
  mixins: [ComponentState],
  emits: ["sendCommand", "save", "reset", "defaults"],
  data() {
    return {
      mqttTopics: [
        { topic: "openWB/chargepoint/+/config", writeable: false },
        { topic: "openWB/consumer/+/config", writeable: true },
        { topic: "openWB/consumer/+/extra_meter", writeable: true },
        { topic: "openWB/consumer/+/module", writeable: true },
        { topic: "openWB/consumer/+/usage", writeable: true },
        { topic: "openWB/counter/get/hierarchy", writeable: false },
        { topic: "openWB/general/extern", writeable: false },
        { topic: "openWB/general/legacy_smarthome_active", writeable: true },
        { topic: "openWB/optional/ep/controllable", writeable: false },
        { topic: "openWB/system/configurable/consumers", writeable: false },
        { topic: "openWB/system/device/+/component/+/config", writeable: false },
        { topic: "openWB/system/device/+/config", writeable: false },
      ],
      selectedVendor: undefined,
      consumerToAdd: undefined,
      showConsumerRemoveModal: false,
      modalConsumer: undefined,
      modalConsumerName: "",
      CONSUMER_CONFIG_FIELDS: ["connected_phases", "phase_1", "max_power", "min_power"],
      commandQueue: [],
      consumerDefaultColor: "#6f42c1",
    };
  },
  computed: {
    installedConsumers() {
      const modules = this.getWildcardTopics("openWB/consumer/+/module");
      const configs = this.getWildcardTopics("openWB/consumer/+/config");
      const usages = this.getWildcardTopics("openWB/consumer/+/usage");

      return Object.fromEntries(
        Object.entries(modules).map(([moduleTopic, module]) => {
          const id = module.id;

          return [
            moduleTopic,
            {
              ...module,
              color: module.color ?? this.consumerDefaultColor,
              config: configs[`openWB/consumer/${id}/config`] ?? {},
              consumerUsage: usages[`openWB/consumer/${id}/usage`] ?? null,
            },
          ];
        }),
      );
    },
    vendorList: {
      get() {
        if (this.$store.state.mqtt["openWB/system/configurable/consumers"] === undefined) {
          return [];
        }
        const configurable = this.$store.state.mqtt["openWB/system/configurable/consumers"];
        return Object.entries(configurable)
          .map(([, group]) => {
            return {
              label: group.group_name,
              options: Object.entries(group.vendors)
                .map(([vendorKey, vendor]) => {
                  return {
                    value: vendorKey,
                    text: vendor.vendor_name,
                  };
                })
                .sort((a, b) => a.text.localeCompare(b.text)),
            };
          })
          .sort((a, b) => -a.label.localeCompare(b.label)); // reverse order to have "openWB" at the top
      },
    },
    consumerList: {
      get() {
        if (this.selectedVendor === undefined) {
          return [];
        }
        const configurable = this.$store.state.mqtt["openWB/system/configurable/consumers"];
        if (!configurable) {
          return [];
        }
        let selectedVendorData = null;
        for (const group of Object.values(configurable)) {
          if (group.vendors && group.vendors[this.selectedVendor]) {
            selectedVendorData = group.vendors[this.selectedVendor];
            break;
          }
        }
        if (!selectedVendorData || !selectedVendorData.consumers) {
          return [];
        }
        return Object.entries(selectedVendorData.consumers)
          .map(([consumerKey, consumer]) => {
            return {
              value: [this.selectedVendor, consumerKey],
              text: consumer.consumer_name,
            };
          })
          .sort((a, b) => a.text.localeCompare(b.text));
      },
    },
    componentConfigurations() {
      return this.getWildcardTopics("openWB/system/device/+/component/+/config");
    },
    // ids of components belonging to a virtual device; virtual counters provide no real measurement
    virtualComponentIds() {
      const devices = this.getWildcardTopics("openWB/system/device/+/config");
      const virtualDeviceIds = Object.values(devices)
        .filter((device) => device?.type === "virtual")
        .map((device) => device.id);
      return Object.entries(this.componentConfigurations)
        .filter(([topic]) => {
          const match = topic.match(/openWB\/system\/device\/(\d+)\/component\//);
          return match && virtualDeviceIds.includes(parseInt(match[1]));
        })
        .map(([, component]) => component?.id);
    },
    // id of the EVU/grid counter (root of the counter hierarchy), which must not be selectable
    evuCounterId() {
      const hierarchy = this.$store.state.mqtt["openWB/counter/get/hierarchy"];
      if (!Array.isArray(hierarchy) || hierarchy.length === 0) return undefined;
      return hierarchy[0]?.id;
    },
    extraMeterLinks() {
      const topics = this.getWildcardTopics("openWB/consumer/+/extra_meter");
      return Object.entries(topics).map(([topic, counterId]) => {
        const match = topic.match(/openWB\/consumer\/(\d+)\/extra_meter/);
        return { consumerId: match ? parseInt(match[1]) : null, counterId };
      });
    },
    hasIntegratedCounter() {
      const result = {};
      Object.values(this.installedConsumers).forEach((consumer) => {
        result[consumer.id] = consumer?.usage?.includes("meter_only") ?? false;
      });
      return result;
    },
    savingData() {
      return this.$store.state.local.savingData;
    },
  },
  watch: {
    savingData(newValue, oldValue) {
      if (newValue === false && oldValue === true) {
        // savingData changed from true to false, meaning the save operation has completed
        // process any queued commands
        while (this.commandQueue.length > 0) {
          const command = this.commandQueue.shift();
          console.debug(`Processing queued command: ${command.command}`);
          this.$emit("sendCommand", command);
        }
        // reset the preventSavingDataModal flag to allow future modals to be shown
        this.$store.commit("storeLocal", {
          name: "preventSavingModal",
          value: false,
        });
      }
    },
  },
  methods: {
    addConsumer() {
      if (!this.consumerToAdd) return;
      this.$emit("sendCommand", {
        command: "addConsumer",
        data: {
          vendor: this.consumerToAdd[0],
          type: this.consumerToAdd[1],
        },
      });
    },
    removeConsumerModal(index, name, event) {
      // prevent further processing of the click event
      event.stopPropagation();
      this.modalConsumer = index;
      this.modalConsumerName = name;
      this.showConsumerRemoveModal = true;
    },
    removeConsumer(event) {
      this.showConsumerRemoveModal = false;
      if (event == "confirm") {
        this.$emit("sendCommand", {
          command: "removeConsumer",
          data: { consumer_id: this.modalConsumer },
        });
      }
    },
    getExtraMeter(consumerId) {
      return this.$store.state.mqtt[`openWB/consumer/${consumerId}/extra_meter`];
    },
    hasExtraMeter(consumerId) {
      return this.getExtraMeter(consumerId) != null;
    },
    setExtraMeter(consumerId, counterId) {
      this.updateState(`openWB/consumer/${consumerId}/extra_meter`, counterId ?? null);
    },
    // counters selectable for this consumer: type counter, excluding the EVU/grid
    // counter, virtual counters and counters already linked to another consumer
    availableCounterOptions(consumerId) {
      const linkedElsewhere = this.extraMeterLinks
        .filter((link) => link.consumerId !== consumerId && link.counterId != null)
        .map((link) => link.counterId);
      const counters = Object.values(this.componentConfigurations)
        .filter((component) => component && this.isComponentType(component.type, "counter"))
        .filter((component) => component.id !== this.evuCounterId)
        .filter((component) => !this.virtualComponentIds.includes(component.id))
        .filter((component) => !linkedElsewhere.includes(component.id))
        .map((component) => ({ value: component.id, text: component.name }))
        .sort((a, b) => a.text.localeCompare(b.text));
      // explicit selectable "none" entry so an existing link can be removed
      return [{ value: null, text: "kein Zähler" }, ...counters];
    },
    isComponentType(componentType, verifier) {
      return componentType.split("_").includes(verifier);
    },
    consumerDeviceConfiguration(consumer, event) {
      const { object, value } = event;
      const isConsumerConfigField = this.CONSUMER_CONFIG_FIELDS.includes(object);
      const targetTopic = isConsumerConfigField
        ? `openWB/consumer/${consumer.id}/config`
        : `openWB/consumer/${consumer.id}/module`;
      this.updateState(targetTopic, value, object);
    },
    showModeSettings(consumer) {
      const type = consumer.consumerUsage?.type;
      return type != null && type !== "meter_only" && type !== "self_controlled";
    },
    showMinPower(consumer) {
      const type = consumer.consumerUsage?.type;
      return (
        type !== "suspendable_onoff" && type !== "continuous" && type !== "meter_only" && type !== "self_controlled"
      );
    },
    getUsageOptions(consumer) {
      if (!Array.isArray(consumer.usage)) return [];
      return consumer.usage.map((use) => ({
        value: use,
        text: this.usageLabels(use),
      }));
    },
    usageLabels(type) {
      const map = {
        meter_only: "Nur Messung",
        suspendable_onoff: "Schaltbar (Ein/Aus)",
        suspendable_tunable: "Stufenlos regelbar",
        continuous: "Dauerverbraucher",
        self_controlled: "Wärmepumpe in Eigensteuerung",
      };
      return map[type] ?? type;
    },
    updateUsage(consumerId, value, path) {
      this.updateState(`openWB/consumer/${consumerId}/usage`, value, path);
    },
    openActiveModeCard(consumerId, activeMode) {
      this.$nextTick(() => {
        const modes = ["instant_charging", "pv_charging", "eco_charging", "scheduled_charging"];
        modes.forEach((mode) => {
          const refName = `card-${consumerId}-${mode}`;
          const cardRef = this.$refs[refName];
          const card = Array.isArray(cardRef) ? cardRef[0] : cardRef;
          if (card) {
            card.isCollapsed = mode !== activeMode;
          }
        });
      });
    },
    todayDateString() {
      const date = new Date();
      const pad = (dateTimePart) => String(dateTimePart).padStart(2, "0");
      return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
    },
    defaultResetTime() {
      return "00:00";
    },
    isResetModeEnabled(consumer) {
      return consumer.consumerUsage?.reset_chargemode?.active;
    },
    currentResetMode(consumer) {
      const selected = consumer.consumerUsage?.reset_chargemode?.frequency?.selected;
      return selected === "once" || selected === "daily" || selected === "weekly" ? selected : "daily";
    },
    setResetEnabled(consumer, active) {
      this.updateUsage(consumer.id, active, "reset_chargemode.active");
      if (!active) return;

      this.updateUsage(consumer.id, true, "reset_chargemode.active");
      const mode = this.currentResetMode(consumer);
      this.setResetMode(consumer, mode);
      this.setResetTime(consumer, this.getResetTime(consumer));
    },
    defaultWeekly() {
      return [false, false, false, false, false, false, false];
    },
    normalizedResetFrequency(consumer) {
      const frequency = consumer.consumerUsage?.reset_chargemode?.frequency;
      const selected = this.currentResetMode(consumer);
      return {
        selected,
        once: frequency?.once ?? this.todayDateString(),
        weekly:
          Array.isArray(frequency?.weekly) && frequency.weekly.length === 7 ? frequency.weekly : this.defaultWeekly(),
      };
    },
    getResetTime(consumer) {
      const time = consumer.consumerUsage?.reset_chargemode?.time;
      return typeof time === "string" && time ? time : this.defaultResetTime();
    },
    setResetTime(consumer, time) {
      if (!time) return;
      this.updateUsage(consumer.id, time, "reset_chargemode.time");
    },
    setResetMode(consumer, mode) {
      if (mode !== "once" && mode !== "daily" && mode !== "weekly") return;
      const frequency = this.normalizedResetFrequency(consumer);
      frequency.selected = mode;
      if (mode === "weekly" && !frequency.weekly.some((enabled) => enabled)) {
        const weekdayIndex = (new Date().getDay() + 6) % 7;
        frequency.weekly[weekdayIndex] = true;
      }
      this.updateUsage(consumer.id, frequency, "reset_chargemode.frequency");
    },
    getResetOnceDate(consumer) {
      return this.normalizedResetFrequency(consumer).once;
    },
    setResetOnceDate(consumer, dateString) {
      if (!dateString) return;
      const frequency = this.normalizedResetFrequency(consumer);
      frequency.once = dateString;
      this.updateUsage(consumer.id, frequency, "reset_chargemode.frequency");
    },
    getResetWeeklyDay(consumer, dayIndex) {
      return this.normalizedResetFrequency(consumer).weekly[dayIndex];
    },
    setResetWeeklyDay(consumer, dayIndex, value) {
      const frequency = this.normalizedResetFrequency(consumer);
      frequency.weekly[dayIndex] = value;
      this.updateUsage(consumer.id, frequency, "reset_chargemode.frequency");
    },
    commandAfterSavingConsumerUsage(command, data, hideSaveModal = false) {
      this.commandQueue.push({ command, data });
      if (hideSaveModal) {
        console.debug(`Hiding save modal before executing command: ${command}`);
        this.$store.commit("storeLocal", {
          name: "preventSavingModal",
          value: true,
        });
      }
      console.debug(`Saving consumer usage data before executing command: ${command}`);
      this.$emit("save", [`openWB/consumer/${data.consumer_id}/usage`]);
    },
  },
};
</script>
