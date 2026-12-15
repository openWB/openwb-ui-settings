<template>
  <openwb-io-modbus-output-device
    class="io-device-king-pigeon-mxxt"
    :io-device="ioDevice"
    :models="models"
    @update:configuration="$emit('update:configuration', $event)"
  >
    <template #intro>
      Die Ethernet Remote I/O Module der Baureihe King Pigeon MxxT werden per Modbus TCP angesteuert. Je nach Modell
      stehen analoge Ausgänge mit 0-10V und digitale Ausgänge zur Verfügung. Die analogen Ausgänge werden in Prozent des
      gewählten Wertebereichs (0-100%) gesetzt, die digitalen Ausgänge werden ein- oder ausgeschaltet, zum Beispiel von
      einem Verbraucher vom Typ "Ausgänge (I/O-Gerät)". Die Eingänge der Module werden nicht unterstützt.
    </template>
  </openwb-io-modbus-output-device>
</template>

<script>
import OpenwbIoDeviceConfigMixin from "../OpenwbIoDeviceConfigMixin.vue";
import OpenwbIoModbusOutputDevice from "../OpenwbIoModbusOutputDevice.vue";
import { MODELS } from "./models.js";

export default {
  name: "IoDeviceKingPigeonMxxt",
  components: { OpenwbIoModbusOutputDevice },
  mixins: [OpenwbIoDeviceConfigMixin],
  emits: ["update:configuration"],
  data() {
    return {
      models: MODELS,
    };
  },
};
</script>
