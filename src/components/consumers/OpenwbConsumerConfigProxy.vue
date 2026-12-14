<template>
  <component
    :is="getComponent()"
    :consumer="consumer"
    @update:configuration="updateConfiguration($event)"
  />
</template>

<script>
import { defineAsyncComponent } from "vue";
import OpenwbConsumerConfigFallback from "./OpenwbConsumerConfigFallback.vue";

// Die Definition muss pro Verbrauchertyp dieselbe bleiben. Wird sie bei jedem Rendern neu erzeugt, hängt Vue das Bauteil
// bei jeder Änderung im Store neu ein. Bauteile, die Topics abonnieren, lösen dadurch eine Endlosschleife aus.
const configComponents = {};

function getConfigComponent(vendor, type) {
  const key = `${vendor}/${type}`;
  if (!(key in configComponents)) {
    console.debug(`loading consumer config: ${vendor} / ${type}`);
    configComponents[key] = defineAsyncComponent({
      loader: () => import(`./${vendor}/${type}/consumer.vue`),
      errorComponent: OpenwbConsumerConfigFallback,
    });
  }
  return configComponents[key];
}

export default {
  name: "OpenwbConsumerConfigProxy",
  props: {
    consumer: { type: Object, required: true },
  },
  emits: ["update:configuration"],
  methods: {
    getComponent() {
      return getConfigComponent(this.consumer.vendor, this.consumer.type);
    },
    updateConfiguration(event) {
      this.$emit("update:configuration", event);
    },
  },
};
</script>
