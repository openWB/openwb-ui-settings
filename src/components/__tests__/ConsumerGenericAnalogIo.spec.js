import { describe, it, expect } from "vitest";
import { h } from "vue";
import { mount } from "@vue/test-utils";
import ConsumerGenericAnalogIo from "../consumers/generic/analog_io/consumer.vue";

const IO_DEVICES = {
  "openWB/system/io/2/config": {
    id: 2,
    name: "DAC Werkstatt",
    type: "dac",
    output: { analog: { AO1: 0, AO2: 0 }, digital: {} },
  },
  "openWB/system/io/1/config": { id: 1, name: "DAC Keller", type: "dac", output: { analog: { AO1: 0 }, digital: {} } },
  "openWB/system/io/3/config": {
    id: 3,
    name: "Dimm-Kit",
    type: "dimm_kit",
    output: { analog: {}, digital: { DO1: false } },
  },
  "openWB/system/io/1/get/fault_state": 0,
};

const SelectInputStub = {
  props: ["options", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "select-input", "data-value": String(this.modelValue) }, [
      ...this.options.map((option) => h("span", { class: "option", "data-value": option.value }, option.text)),
    ]);
  },
};
const AlertStub = {
  props: ["subtype"],
  render() {
    return h("div", { class: "alert", "data-subtype": this.subtype }, this.$slots.default ? this.$slots.default() : []);
  },
};
const HeadingStub = {
  render() {
    return h("div", this.$slots.default ? this.$slots.default() : []);
  },
};

function mountConsumer(configuration, mqtt = IO_DEVICES) {
  return mount(ConsumerGenericAnalogIo, {
    props: { consumer: { id: 5, type: "analog_io", vendor: "generic", configuration } },
    global: {
      mocks: { $store: { state: { mqtt } } },
      mixins: [{ methods: { doSubscribe() {}, doUnsubscribe() {} } }],
      stubs: {
        "openwb-base-heading": HeadingStub,
        "openwb-base-alert": AlertStub,
        "openwb-base-select-input": SelectInputStub,
      },
    },
  });
}

function alerts(wrapper, subtype) {
  return wrapper.findAll(`.alert[data-subtype='${subtype}']`);
}

describe("consumers/generic/analog_io/consumer.vue", () => {
  it("lists the analog outputs of all I/O devices sorted by ID", () => {
    const wrapper = mountConsumer({ io_device: null, analog_output: null });
    const options = wrapper.findAll(".option");
    expect(options.map((option) => option.text())).toEqual([
      "DAC Keller (ID: 1) - AO1",
      "DAC Werkstatt (ID: 2) - AO1",
      "DAC Werkstatt (ID: 2) - AO2",
    ]);
    expect(options.map((option) => option.attributes("data-value"))).toEqual(["1/AO1", "2/AO1", "2/AO2"]);
  });

  it("does not list I/O devices without analog outputs", () => {
    const wrapper = mountConsumer({ io_device: null, analog_output: null });
    expect(wrapper.text()).not.toContain("Dimm-Kit");
  });

  it("selects the configured output", () => {
    const wrapper = mountConsumer({ io_device: 2, analog_output: "AO2" });
    expect(wrapper.find(".select-input").attributes("data-value")).toBe("2/AO2");
    expect(alerts(wrapper, "warning")).toHaveLength(0);
    expect(alerts(wrapper, "danger")).toHaveLength(0);
  });

  it("selects nothing if no output is configured", () => {
    const wrapper = mountConsumer({ io_device: null, analog_output: null });
    expect(wrapper.find(".select-input").attributes("data-value")).toBe("null");
    expect(alerts(wrapper, "danger")).toHaveLength(0);
  });

  it("warns if no I/O device with analog outputs is available", () => {
    const wrapper = mountConsumer(
      { io_device: null, analog_output: null },
      { "openWB/system/io/3/config": IO_DEVICES["openWB/system/io/3/config"] },
    );
    expect(wrapper.findAll(".option")).toHaveLength(0);
    expect(alerts(wrapper, "warning")).toHaveLength(1);
    expect(alerts(wrapper, "warning")[0].text()).toContain("kein I/O-Gerät mit analogen Ausgängen");
  });

  it("shows an error if the configured output does not exist anymore", () => {
    const missingOutput = mountConsumer({ io_device: 1, analog_output: "AO2" });
    expect(alerts(missingOutput, "danger")).toHaveLength(1);
    expect(alerts(missingOutput, "danger")[0].text()).toContain('"AO2"');
    expect(missingOutput.find(".select-input").attributes("data-value")).toBe("null");
    const missingDevice = mountConsumer({ io_device: 9, analog_output: "AO1" });
    expect(alerts(missingDevice, "danger")).toHaveLength(1);
  });

  it("emits I/O device and output when an output is selected", () => {
    const wrapper = mountConsumer({ io_device: null, analog_output: null });
    wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", "2/AO2");
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: 2, object: "configuration.io_device" }],
      [{ value: "AO2", object: "configuration.analog_output" }],
    ]);
  });

  it("ignores unknown selections", () => {
    const wrapper = mountConsumer({ io_device: null, analog_output: null });
    wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", "9/AO9");
    expect(wrapper.emitted("update:configuration")).toBeUndefined();
  });
});
