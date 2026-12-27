<template>
  <openwb-base-setting-element>
    <template #title>{{ title }}</template>
    <template
      v-if="$slots.help"
      #help
    >
      <slot name="help" />
    </template>
    <div class="col checkbox-list">
      <div
        v-for="option in options"
        :key="option.value"
        class="form-check"
      >
        <input
          :id="`${uid}-${option.value}`"
          v-model="value"
          class="form-check-input"
          type="checkbox"
          :value="option.value"
        />
        <label
          class="form-check-label"
          :for="`${uid}-${option.value}`"
        >
          {{ option.text }}
        </label>
      </div>
    </div>
  </openwb-base-setting-element>
</template>

<script>
import OpenwbBaseSettingElement from "../OpenwbBaseSettingElement.vue";
import BaseSettingComponents from "../mixins/BaseSettingComponents.vue";

export default {
  name: "ChargeLogCheckboxList",
  components: { OpenwbBaseSettingElement },
  mixins: [BaseSettingComponents],
  props: {
    title: { type: String, required: true },
    modelValue: { type: Array, required: true },
    options: { type: Array, required: true },
  },
  emits: ["update:modelValue"],
  computed: {
    value: {
      get() {
        return this.modelValue;
      },
      set(newValue) {
        this.$emit("update:modelValue", newValue);
      },
    },
  },
};
</script>

<style scoped>
.checkbox-list {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(13rem, 1fr));
}
</style>
