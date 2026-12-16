import { h } from "vue";
import { mount } from "@vue/test-utils";

export const SelectInputStub = {
  props: ["options", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "select-input" }, [
      ...this.options.map((option) => h("span", { class: "option" }, option.value)),
      this.$slots.help ? h("div", { class: "help" }, this.$slots.help()) : undefined,
    ]);
  },
};

export const ButtonGroupInputStub = {
  props: ["title", "buttons", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "button-group-input", "data-title": this.title, "data-value": String(this.modelValue) }, [
      ...this.buttons.map((button) => h("span", { class: "button" }, button.text)),
      this.$slots.help ? this.$slots.help() : undefined,
    ]);
  },
};

export const SlotStub = {
  render() {
    return h("div", this.$slots.default ? this.$slots.default() : undefined);
  },
};

export function mountIoDevice(component, configuration, { id = 3, props = {}, slots = {} } = {}) {
  return mount(component, {
    props: { ioDevice: { id, name: "I/O-Gerät", type: "test", configuration }, ...props },
    slots: slots,
    global: {
      stubs: {
        "openwb-base-alert": SlotStub,
        "openwb-base-heading": SlotStub,
        "openwb-base-copy-to-clipboard": SlotStub,
        "openwb-base-number-input": true,
        "openwb-base-text-input": true,
        "openwb-base-select-input": SelectInputStub,
        "openwb-base-button-group-input": ButtonGroupInputStub,
      },
    },
  });
}

export function analogOutputs(wrapper) {
  return wrapper.findAll(".button-group-input");
}
