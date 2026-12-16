<template>
  <openwb-io-modbus-output-device
    class="io-device-dac"
    :io-device="ioDevice"
    :models="models"
    @update:configuration="$emit('update:configuration', $event)"
  >
    <template #intro>
      Der Digital-Analog-Wandler (DAC) wird per Modbus TCP angesteuert. Je nach Modell stehen ein oder mehrere
      Analogausgänge mit 0-10V oder 0-20mA zur Verfügung. Die analogen Ausgänge werden in Prozent des gewählten
      Wertebereichs (0-100%) gesetzt, zum Beispiel von einem Verbraucher vom Typ "Ausgänge (I/O-Gerät)".
    </template>
    <template #model-help>
      Je nach Modell und Ausgang wird das angeschlossene Gerät mit einem Signal von 0-10V (Spannung) oder 0-20mA (Strom)
      gesteuert.
    </template>
  </openwb-io-modbus-output-device>
</template>

<script>
import OpenwbIoDeviceConfigMixin from "../OpenwbIoDeviceConfigMixin.vue";
import OpenwbIoModbusOutputDevice from "../OpenwbIoModbusOutputDevice.vue";
import { MODELS } from "./models.js";

export default {
  name: "IoDeviceDac",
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
