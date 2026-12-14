import { describe, it, expect } from "vitest";
import { h } from "vue";
import { mount } from "@vue/test-utils";
import IoDeviceDac from "../io_devices/dac/io_device.vue";

const SelectInputStub = {
  props: ["options", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h(
      "div",
      { class: "select-input" },
      this.options.map((option) => h("span", { class: "option" }, option.value)),
    );
  },
};
const ButtonGroupInputStub = {
  props: ["title", "buttons", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "button-group-input", "data-title": this.title, "data-value": String(this.modelValue) }, [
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

function mountDac(configuration, id = 3) {
  return mount(IoDeviceDac, {
    props: { ioDevice: { id, name: "DAC", type: "dac", configuration } },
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

function outputs(wrapper) {
  return wrapper.findAll(".button-group-input");
}

describe("io_devices/dac/io_device.vue", () => {
  it("offers all models", () => {
    const wrapper = mountDac({ model: "N4Dac02" });
    const values = wrapper.findAll(".option").map((option) => option.text());
    expect(values).toEqual(["N4Dac02", "DA02", "M120T", "AA02B"]);
  });

  it("lists the single output of a model with one output", () => {
    const items = outputs(mountDac({ model: "DA02" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual(["Ausgang AO1: Wertebereich"]);
  });

  it("lists both outputs of the M120T", () => {
    const items = outputs(mountDac({ model: "M120T" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual([
      "Ausgang AO1: Wertebereich",
      "Ausgang AO2: Wertebereich",
    ]);
  });

  it("lists no outputs without a valid model", () => {
    expect(outputs(mountDac({ model: undefined }))).toHaveLength(0);
    expect(outputs(mountDac({ model: "unbekannt" }))).toHaveLength(0);
  });

  it("shows the topic for manual control per output", () => {
    const items = outputs(mountDac({ model: "M120T" }, 7));
    expect(items[0].text()).toContain("openWB/set/system/io/7/set/manual/analog_output/AO1");
    expect(items[1].text()).toContain("openWB/set/system/io/7/set/manual/analog_output/AO2");
  });

  it("offers standard and full range as buttons", () => {
    const voltage = outputs(mountDac({ model: "N4Dac02" }))[0];
    expect(voltage.findAll(".button").map((button) => button.text())).toEqual(["Standard (1-10V)", "Komplett (0-10V)"]);
    const current = outputs(mountDac({ model: "AA02B" }))[0];
    expect(current.findAll(".button").map((button) => button.text())).toEqual([
      "Standard (4-20mA)",
      "Komplett (0-20mA)",
    ]);
  });

  it("uses the standard range unless the output is set to the full range", () => {
    const items = outputs(mountDac({ model: "M120T", full_signal_range: { AO1: false, AO2: true } }));
    expect(items.map((item) => item.attributes("data-value"))).toEqual(["false", "true"]);
    expect(outputs(mountDac({ model: "M120T" })).map((item) => item.attributes("data-value"))).toEqual([
      "false",
      "false",
    ]);
  });

  it("describes the value range of the selected range for voltage models", () => {
    const standard = outputs(mountDac({ model: "N4Dac02", full_signal_range: { AO1: false } }))[0];
    expect(standard.text()).toContain("0 entspricht 1V, 100 entspricht 10V");
    expect(standard.text()).toContain("entspricht 5,5V");
    const full = outputs(mountDac({ model: "N4Dac02", full_signal_range: { AO1: true } }))[0];
    expect(full.text()).toContain("0 entspricht 0V, 100 entspricht 10V");
    expect(full.text()).toContain("entspricht 5V");
  });

  it("describes the value range of the selected range for current models", () => {
    const standard = outputs(mountDac({ model: "AA02B", full_signal_range: { AO1: false } }))[0];
    expect(standard.text()).toContain("0 entspricht 4mA, 100 entspricht 20mA");
    expect(standard.text()).toContain("entspricht 12mA");
    const full = outputs(mountDac({ model: "AA02B", full_signal_range: { AO1: true } }))[0];
    expect(full.text()).toContain("0 entspricht 0mA, 100 entspricht 20mA");
    expect(full.text()).toContain("entspricht 10mA");
  });

  it("emits the signal range of the changed output only", () => {
    const wrapper = mountDac({ model: "M120T", full_signal_range: { AO1: false, AO2: false } });
    wrapper.findAllComponents(ButtonGroupInputStub)[1].vm.$emit("update:modelValue", true);
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: true, object: "configuration.full_signal_range.AO2" }],
    ]);
  });
});
