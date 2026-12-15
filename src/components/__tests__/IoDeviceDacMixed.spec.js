import { describe, it, expect, vi } from "vitest";
import { h } from "vue";
import { mount } from "@vue/test-utils";
import IoDeviceDac from "../io_devices/dac/io_device.vue";

// Gerät mit analogen Ausgängen unterschiedlichen Typs
vi.mock("../io_devices/dac/models.js", () => ({
  SIGNALS: {
    voltage: { unit: "V", max: 10, liveZero: 1 },
    current: { unit: "mA", max: 20, liveZero: 4 },
  },
  MODELS: [
    {
      value: "Gemischt",
      text: "Gemischt",
      analogOutputs: [
        { name: "AO1", signal: "voltage" },
        { name: "AO2", signal: "current" },
      ],
    },
  ],
}));

const SelectInputStub = {
  props: ["options"],
  render() {
    return h("div", { class: "select-input" });
  },
};
const ButtonGroupInputStub = {
  props: ["title", "buttons", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "button-group-input", "data-title": this.title }, [
      ...this.buttons.map((button) => h("span", { class: "button" }, button.text)),
      this.$slots.help ? this.$slots.help() : undefined,
    ]);
  },
};
const SlotStub = {
  render() {
    return h("div", this.$slots.default ? this.$slots.default() : undefined);
  },
};

function mountDac(configuration) {
  return mount(IoDeviceDac, {
    props: { ioDevice: { id: 3, name: "DAC", type: "dac", configuration } },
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

function output(wrapper, name) {
  return wrapper.find(`.button-group-input[data-title='Ausgang ${name}: Wertebereich']`);
}

describe("io_devices/dac/io_device.vue with analog outputs of different types", () => {
  it("offers the range of each output in its own unit", () => {
    const wrapper = mountDac({ model: "Gemischt" });
    expect(
      output(wrapper, "AO1")
        .findAll(".button")
        .map((button) => button.text()),
    ).toEqual(["Standard (1-10V)", "Komplett (0-10V)"]);
    expect(
      output(wrapper, "AO2")
        .findAll(".button")
        .map((button) => button.text()),
    ).toEqual(["Standard (4-20mA)", "Komplett (0-20mA)"]);
  });

  it("describes the value range of each output with its own unit", () => {
    const wrapper = mountDac({ model: "Gemischt", full_signal_range: { AO1: false, AO2: false } });
    expect(output(wrapper, "AO1").text()).toContain("0 entspricht 1V, 100 entspricht 10V");
    expect(output(wrapper, "AO2").text()).toContain("0 entspricht 4mA, 100 entspricht 20mA");
    expect(output(wrapper, "AO2").text()).not.toContain("10V");
  });

  it("uses the signal range of each output independently", () => {
    const wrapper = mountDac({ model: "Gemischt", full_signal_range: { AO1: false, AO2: true } });
    expect(output(wrapper, "AO1").text()).toContain("0 entspricht 1V");
    expect(output(wrapper, "AO2").text()).toContain("0 entspricht 0mA");
    expect(output(wrapper, "AO2").text()).toContain("entspricht 10mA");
  });
});
