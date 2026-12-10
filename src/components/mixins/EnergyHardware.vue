<script>
// Which energy sources exist; the component has to subscribe to HARDWARE_TOPICS itself.
export const HARDWARE_TOPICS = [
  "openWB/system/device/+/component/+/config",
  "openWB/chargepoint/+/get/evse_signaling",
].map((topic) => ({ topic, writeable: false }));

export default {
  name: "EnergyHardware",
  computed: {
    availableHardware() {
      return { inverter: this.hasInverter, battery: this.hasBattery, bidi: this.hasBidiChargePoint };
    },
    hasInverter() {
      return this.hasComponentType("inverter");
    },
    hasBattery() {
      return this.hasComponentType("bat");
    },
    // Ladepunkt meldet HLC und kann damit bidirektional laden
    hasBidiChargePoint() {
      return Object.values(this.getWildcardTopics("openWB/chargepoint/+/get/evse_signaling") || {}).includes("HLC");
    },
  },
  methods: {
    hasComponentType(verifier) {
      return Object.values(this.getWildcardTopics("openWB/system/device/+/component/+/config") || {}).some(
        (component) => component?.type?.split("_").includes(verifier),
      );
    },
  },
};
</script>
