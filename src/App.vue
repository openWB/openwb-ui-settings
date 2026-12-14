<template>
  <header>
    <nav-bar @send-command="sendCommand" />
  </header>
  <div
    role="main"
    class="container"
  >
    <div id="content">
      <h1>{{ $route.meta.heading }}</h1>
      <router-view
        @save="saveValues"
        @reset="resetValues"
        @defaults="setDefaultValues"
        @send-command="sendCommand"
      />
    </div>
  </div>
  <page-footer />
  <mqtt-connection-state
    :connected="connected"
    :initial-connection-pending="initialConnectionState === 'pending'"
  />
  <user-info @send-command="sendCommand" />
  <messages />
  <blocker />
  <update-feedback :prompt="true" />
  <os-update
    :prompt="true"
    @send-command="sendCommand"
  />
</template>

<script>
import NavBar from "./components/OpenwbPageNavbar.vue";
import PageFooter from "./components/OpenwbPageFooter.vue";
import UserInfo from "./components/OpenwbPageUser.vue";
import MqttConnectionState from "./components/OpenwbPageMqttConnectionState.vue";
import Messages from "./components/OpenwbPageMessages.vue";
import Blocker from "./components/OpenwbPageBlocker.vue";
import UpdateFeedback from "./components/OpenwbUpdateFeedback.vue";
import OsUpdate from "./components/OpenwbOsUpdate.vue";
import mqtt from "mqtt";

const CONNECTING_GRACE_PERIOD = 10000;

export default {
  name: "OpenwbSettingsApp",
  components: {
    NavBar,
    PageFooter,
    UserInfo,
    MqttConnectionState,
    Messages,
    Blocker,
    UpdateFeedback,
    OsUpdate,
  },
  provide() {
    return { updateFeedbackState: this.updateFeedbackState };
  },
  data() {
    return {
      updateFeedbackState: {
        expectedValue: undefined,
        waiting: false,
        timeout: null,
        error: "",
        messageKey: null,
      },
      client: null,
      connected: false,
      // state of the first connection after page load: "pending", "established" or "failed"
      initialConnectionState: "pending",
      initialConnectionTimeout: null,
      reconnecting: false,
      reconnectAttempts: 0,
      reconnectBackoff: 2000,
      maxReconnectBackoff: 20000,
      connection: {
        protocol: location.protocol == "https:" ? "wss" : "ws",
        protocolVersion: 5,
        host: location.hostname,
        port: parseInt(location.port) || (location.protocol == "https:" ? 443 : 80),
        path: "/ws",
        // keep the client id across reconnects, topics such as "openWB/log/<clientId>/data" depend on it
        clientId: "openwb_settings_" + Math.random().toString(16).substring(2, 10),
        connectTimeout: 4000,
        // ping more often than the idle timeout of proxies (e.g. cloud access) to keep the connection alive
        keepalive: 30,
        reconnectPeriod: 0, // we handle reconnection manually with linear backoff
        resubscribe: true,
        properties: {
          requestResponseInformation: true,
          requestProblemInformation: true,
        },
      },
      dataTimeout: null,
    };
  },
  computed: {
    /**
     * @return {Str} - Mqtt client id of our connection
     */
    mqttClientId() {
      return this.connection.clientId;
    },
    /**
     * @return {Array} - Array of topics (String)
     */
    topicList() {
      return Object.keys(this.$store.state.mqtt);
    },
    // connected wird jetzt direkt aus data verwendet
    // ...existing code...
    nodeEnv() {
      return import.meta.env.MODE;
    },
  },
  created() {
    this.initialConnectionTimeout = setTimeout(() => {
      if (this.initialConnectionState === "pending") {
        console.warn("MQTT connection could not be established within grace period");
        this.initialConnectionState = "failed";
      }
    }, CONNECTING_GRACE_PERIOD);
    this.createConnection();
  },
  methods: {
    /**
     * Send topics to broker
     * @param {Array} topicsToSave - The topics to save
     */
    async saveValues(topicsToSave = undefined) {
      function sleep(milliseconds) {
        return new Promise((resolve) => setTimeout(resolve, milliseconds));
      }

      function isWildcardTopic(topic) {
        return topic.includes("#") || topic.includes("+");
      }

      this.$store.commit("storeLocal", {
        name: "savingData",
        value: true,
      });
      try {
        // collect data
        let topics = {};
        if (topicsToSave === undefined) {
          console.error("no topics to save defined!");
          return;
        }
        if (Array.isArray(topicsToSave)) {
          topicsToSave.forEach((topicToSave) => {
            if (isWildcardTopic(topicToSave)) {
              console.debug("expanding wildcard topic:", topicToSave);
              const wildcardTopics = this.getWildcardTopics(topicToSave);
              Object.entries(wildcardTopics).forEach(([wildcardTopic, payload]) => {
                console.debug("adding topic to save:", wildcardTopic);
                topics[wildcardTopic] = payload;
              });
            } else {
              console.debug("adding topic to save:", topicToSave);
              topics[topicToSave] = this.$store.state.mqtt[topicToSave];
            }
          });
        } else {
          console.error("expected array, got ", typeof topicsToSave);
          return;
        }
        for (const [topic, payload] of Object.entries(topics)) {
          // skip topics starting with "$CONTROL"
          if (topic.startsWith("$CONTROL")) {
            console.debug("skipping control topic:", topic);
            continue;
          }
          let setTopic = topic.replace("openWB/", "openWB/set/");
          console.debug("saving data:", setTopic, payload);
          this.doPublish(setTopic, payload);
          // publishing without sleeping is inconsistent! (mqtt v4.3.7)
          // This may change with newer versions.
          await sleep(50);
        }
      } finally {
        this.$store.commit("storeLocal", {
          name: "savingData",
          value: false,
        });
      }
    },
    /**
     * Reload topics from broker
     * @param {Array} topicsToReset - The topics to reset
     */
    resetValues(topicsToReset = this.topicList) {
      console.debug("resetting values...");
      console.debug("topics: ", topicsToReset);
      // simply unsubscribe and subscribe to broker
      this.doUnsubscribe(topicsToReset);
      this.doSubscribe(topicsToReset);
    },
    /**
     * ToDo
     */
    setDefaultValues() {
      console.debug("setting default values... (ToDo)");
    },
    /**
     * Sends a command via broker to the backend
     * @param {Object} event - Command object to send
     */
    sendCommand(event) {
      console.debug("sendCommand:", event);
      this.doPublish(`openWB/set/command/${this.mqttClientId}/todo/${event.command}`, event, false);
    },
    /**
     * Establishes a connection to the configured broker
     */
    createConnection() {
      if (this.client) {
        console.debug("MQTT client already exists, skipping createConnection.");
        return;
      }
      // Connect string, and specify the connection method used through protocol
      // ws not encrypted WebSocket connection
      // wss encrypted WebSocket connection
      const { protocol, host, port, path, ...options } = this.connection;
      const connectUrl = `${protocol}://${host}:${port}${path}`;
      let [user, pass] = this.$cookies
        .get("mqtt")
        ?.match(/^([^:]+):(.+)$/)
        ?.slice(1) || [null, null];
      if (!(user && pass)) {
        console.debug("Anonymous mqtt connection (no cookie set)");
      }
      if ((this.nodeEnv !== "production" || protocol == "wss") && user && pass) {
        console.debug(`Using mqtt credentials from cookie: "${user}" / "${pass.charAt(0)}..."`);
        options.username = user;
        options.password = pass;
        if (user === "admin" && pass === "openwb") {
          console.warn("Using default mqtt credentials! This is insecure and not recommended for production systems.");
          if (!this.reconnecting) {
            this.postClientMessage(
              "Warnung: Es werden die Standard-Zugangsdaten für MQTT verwendet! Dies ist unsicher und wird für Produktivsysteme nicht empfohlen.",
              "warning",
            );
          }
        }
      }
      console.debug("connecting to broker:", connectUrl);
      this.client = mqtt.connect(connectUrl, options);
      // reset backoff on successful connection
      this.client.on("connect", () => {
        const isReconnect = this.initialConnectionState === "established";
        this.connected = true;
        this.initialConnectionState = "established";
        clearTimeout(this.initialConnectionTimeout);
        this.reconnectAttempts = 0;
        this.reconnectBackoff = 2000;
        this.reconnecting = false;
        console.debug("Connection succeeded! ClientId: ", this.client.options.clientId);
        if (user) {
          this.postClientMessage(`Angemeldet als "${user}".`, "success");
          this.$store.commit("storeLocal", { name: "username", value: user });
        }
        // after 5 seconds check if we received any data, if not, the connection is probably not working
        this.dataTimeout = setTimeout(() => {
          console.warn(
            "No data received after 5 seconds, connection might not be working. Removing mqtt cookie and trying again with anonymous connection.",
          );
          if (user) {
            // this.postClientMessage(
            //   "Es wurden zwar Anmeldeinformationen gefunden, aber nach 5 Sekunden keine Daten empfangen. Die Verbindung scheint nicht zu funktionieren. " +
            //     "Anmeldedaten werden entfernt und es wird erneut mit anonymer Verbindung versucht.",
            //   "warning",
            // );
            this.$cookies.remove("mqtt");
            this.reconnectMqttClient();
          } else {
            // this.postClientMessage(
            //   "Es wurden keine Anmeldeinformationen gefunden und nach 1 Sekunde keine Daten empfangen. Die Verbindung scheint nicht zu funktionieren.",
            //   "danger",
            // );
          }
        }, 5000);
        if (isReconnect) {
          const activeTopics = Object.keys(this.$store.state.mqttSubscriptions);
          console.debug("Restoring subscriptions after reconnect:", activeTopics);
          if (activeTopics.length > 0) {
            this.client.subscribe(activeTopics, {}, (error) => {
              if (error) {
                console.error("Restoring subscriptions failed", error);
              }
            });
          }
        } else {
          // required for route guards
          this.doSubscribe(
            [
              "openWB/system/boot_done",
              "openWB/system/dataprotection_acknowledged",
              "openWB/system/usage_terms_acknowledged",
              "openWB/system/installAssistantDone",
              "openWB/system/security/access/+",
            ],
            true,
          );
        }
      });
      this.client.on("error", (error) => {
        this.connected = false;
        console.error("Connection failed", error);
        if (error instanceof mqtt.ErrorWithReasonCode) {
          console.error("Reason code:", error.code);
        }
        // handle not authorized error (code 135 or 137)
        if ([135, 137].includes(error.code) && user != null) {
          this.$cookies.remove("mqtt");
          this.$store.commit("storeLocal", { name: "username", value: null });
          this.postClientMessage(
            "Fehler: Anmeldung fehlgeschlagen. Bitte überprüfen Sie die Zugangsdaten und melden Sie sich erneut an.",
            "danger",
          );
          window.setTimeout(() => {
            location.reload();
          }, 1000);
        } else {
          this.reconnectMqttClient();
        }
      });
      this.client.on("message", (topic, message) => {
        if (this.dataTimeout) {
          clearTimeout(this.dataTimeout);
          this.dataTimeout = null;
        }
        if (message.toString().length > 0) {
          let myPayload;
          try {
            myPayload = JSON.parse(message.toString());
          } catch (error) {
            console.debug("Json parsing failed, fallback to string: ", topic, error);
            myPayload = message.toString();
          }
          this.$store.commit("updateTopic", {
            topic: topic,
            payload: myPayload,
          });
        } else {
          this.$store.commit("removeTopic", topic);
          // this.$store.commit("updateTopic", {
          //   topic: topic,
          //   payload: undefined,
          // });
        }
      });
      this.client.on("end", () => {
        this.connected = false;
        console.error("mqtt connection ended");
        // this.reconnectMqttClient();
      });
      this.client.on("close", () => {
        this.connected = false;
        console.error("mqtt connection closed");
        this.reconnectMqttClient();
      });
      this.client.on("offline", () => {
        this.connected = false;
        console.error("mqtt connection offline");
        this.reconnectMqttClient();
      });
      this.client.on("disconnect", () => {
        this.connected = false;
        console.error("mqtt connection disconnected");
        this.reconnectMqttClient();
      });
      this.client.on("reconnect", () => {
        console.error("mqtt connection reconnecting...");
      });
    },
    endConnection(force = true) {
      if (this.client) {
        console.warn("Ending mqtt connection...");
        try {
          // force: true closes the client immediately without waiting for in-flight messages,
          // which is what we want when we handle reconnection manually with linear backoff
          this.client.end(force);
        } catch (e) {
          console.error("Error while ending client", e);
        }
        this.connected = false;
        this.$store.commit("storeLocal", { name: "username", value: null });
        if (this.dataTimeout) {
          clearTimeout(this.dataTimeout);
          this.dataTimeout = null;
        }
        this.client = null;
      } else {
        console.error("No mqtt connection to end.");
      }
    },
    reconnectMqttClient() {
      if (this.reconnecting) {
        console.debug("Reconnect already in progress, skipping.");
        return;
      }
      this.reconnecting = true;
      // hard close existing connection to ensure clean state for next connection attempt
      this.endConnection();
      // linear backoff
      const backoff = Math.min(this.reconnectBackoff * this.reconnectAttempts, this.maxReconnectBackoff);
      console.warn(`Reconnect attempt #${this.reconnectAttempts + 1} in ${backoff / 1000}s ...`);
      setTimeout(() => {
        this.createConnection();
        this.reconnectAttempts++;
        this.reconnecting = false;
      }, backoff);
    },
    doSubscribe(topics, forceSubscribe = false) {
      topics.forEach((topic) => {
        let subscribe = false;
        this.$store.commit("addSubscription", topic);
        if (this.$store.getters.subscriptionCount(topic) === 1) {
          if (topic.includes("#") || topic.includes("+")) {
            console.debug("skipping init of wildcard topic:", topic);
          } else {
            this.$store.commit("addTopic", {
              topic: topic,
              payload: undefined,
            });
          }
          subscribe = true;
        } else {
          console.debug("Already subscribed to topic: ", topic);
          if (forceSubscribe) {
            console.debug("Force subscribing to topic: ", topic);
            subscribe = true;
          }
        }
        if (subscribe) {
          console.debug("Subscribing to topic: ", topic);
          this.client.subscribe(topic, {}, (error) => {
            if (error) {
              this.postClientMessage(
                `Daten konnten nicht abonniert werden.<br />Topic: ${topic}<br />${error}`,
                "danger",
              );
              this.$store.commit("removeSubscription", topic);
              return;
            }
          });
        }
      });
    },
    doUnsubscribe(topics) {
      topics.forEach((topic) => {
        this.$store.commit("removeSubscription", topic);
        if (this.$store.getters.subscriptionCount(topic) == 0) {
          this.client.unsubscribe(topic, (error) => {
            if (error) {
              console.error("Unsubscribe error", error);
              this.postClientMessage(
                `Daten konnten nicht abbestellt werden.<br />Topic: ${topic}<br />${error}`,
                "danger",
              );
            }
          });
          if (topic.includes("#") || topic.includes("+")) {
            console.debug("expanding wildcard topic:", topic);
            Object.keys(this.getWildcardTopics(topic)).forEach((wildcardTopic) => {
              console.debug("removing wildcardTopic:", wildcardTopic);
              this.$store.commit("removeTopic", wildcardTopic);
            });
          } else {
            console.debug("removing topic:", topic);
            this.$store.commit("removeTopic", topic);
          }
        } else {
          console.debug("Still subscribed to topic: ", topic);
        }
      });
    },
    doPublish(topic, payload, retain = true, qos = 2) {
      let options = {
        qos: qos,
        retain: retain,
      };
      this.client.publish(topic, JSON.stringify(payload), options, (error) => {
        if (error) {
          console.error("Publish error", error);
          this.postClientMessage(
            `Daten konnten nicht geschrieben werden.<br />Topic: ${topic}<br />${error}`,
            "danger",
          );
        }
      });
    },
    postClientMessage(message, type = "secondary") {
      console.debug("postMessage:", message, type);
      const timestamp = Date.now();
      this.$store.commit({
        type: "addClientMessage",
        timestamp: timestamp,
        payload: {
          message: message,
          type: type,
          source: "client",
          timestamp: Math.floor(timestamp / 1000),
        },
      });
    },
    // ToDo: this is a duplicate of the method in the ComponentState.vue mixin
    // refactor to a shared method!
    getWildcardTopics(baseTopic, isRegex = false) {
      let baseTopicRegex = baseTopic;
      if (!isRegex) {
        // build a valid regex based on the provided wildcard topic
        baseTopicRegex =
          "^" + baseTopic.replaceAll("/", "\\/").replaceAll("+", "[^+/]+").replaceAll("#", "[^#/]+") + "$";
      }
      // filter and return all topics matching our regex
      return Object.keys(this.$store.state.mqtt)
        .filter((key) => {
          return key.match(baseTopicRegex);
        })
        .reduce((obj, key) => {
          return {
            ...obj,
            [key]: this.$store.state.mqtt[key],
          };
        }, {});
    },
  },
};
</script>

<style>
#app {
  font-family: "Avenir", "Helvetica", "Arial", sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
}

.container[role="main"] {
  padding: 60px 15px 30px;
}

.clickable {
  cursor: pointer;
}

.clickable[disabled="true"] {
  /* prevent pointer events on the icon when disabled */
  pointer-events: none;
  /* visually indicate that the icon is disabled */
  opacity: 0.5;
}

.not-clickable {
  cursor: not-allowed;
}

.bg-primary,
.bg-secondary,
.bg-info,
.bg-danger,
.bg-success,
.bg-dark,
.bg-purple {
  color: white;
}

.bg-warning,
.bg-pink,
.bg-light,
.bg-white {
  color: #212529;
}

.border-pink {
  border-color: var(--pink) !important;
}

.bg-pink {
  background-color: var(--pink) !important;
}

.border-purple {
  border-color: var(--purple) !important;
}

.bg-purple {
  background-color: var(--purple) !important;
}

@media (min-width: 1600px) {
  .container,
  .container-lg,
  .container-md,
  .container-sm,
  .container-xl {
    max-width: 1500px !important;
  }
}
</style>
