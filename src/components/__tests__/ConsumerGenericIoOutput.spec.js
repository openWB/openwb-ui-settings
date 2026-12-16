import { describe, it, expect } from "vitest";
import { h } from "vue";
import { mount } from "@vue/test-utils";
import ConsumerGenericIoOutput from "../consumers/generic/io_output/consumer.vue";

function ioDevice(id, name, type, analog, digital) {
  return [
    `openWB/system/io/${id}/config`,
    { id, name, type, output: { analog: Object.fromEntries(analog), digital: Object.fromEntries(digital) } },
  ];
}

const IO_DEVICES = Object.fromEntries([
  ioDevice(
    2,
    "DAC Werkstatt",
    "dac",
    [
      ["AO1", 0],
      ["AO2", 0],
    ],
    [],
  ),
  ioDevice(1, "DAC Keller", "dac", [["AO1", 0]], []),
  ioDevice(
    3,
    "Dimm-Kit",
    "dimm_kit",
    [],
    [
      ["DO1", false],
      ["DO2", false],
    ],
  ),
  ioDevice(4, "AddOn", "add_on", [], [["LED1", false]]),
  ioDevice(5, "EEBus", "eebus", [], []),
  ["openWB/system/io/1/get/fault_state", 0],
]);

const SelectInputStub = {
  props: ["options", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "select-input", "data-value": String(this.modelValue) }, [
      ...this.options.map((option) => h("span", { class: "option", "data-value": option.value }, option.text)),
    ]);
  },
};
const ButtonGroupInputStub = {
  props: ["title", "buttons", "modelValue"],
  emits: ["update:modelValue"],
  render() {
    return h("div", { class: "button-group-input", "data-title": this.title, "data-value": String(this.modelValue) }, [
      ...this.buttons.map((button) => h("span", { class: "button" }, button.text)),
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

function configuration(values = {}) {
  return { io_device: null, output_type: null, output: null, invert: false, ...values };
}

function mountConsumer(configurationValues, usage = undefined, mqtt = IO_DEVICES) {
  return mount(ConsumerGenericIoOutput, {
    props: {
      consumer: {
        id: 5,
        type: "io_output",
        vendor: "generic",
        configuration: configuration(configurationValues),
        consumerUsage: usage ? { type: usage } : null,
      },
    },
    global: {
      mocks: { $store: { state: { mqtt } } },
      mixins: [{ methods: { doSubscribe() {}, doUnsubscribe() {} } }],
      stubs: {
        "openwb-base-heading": HeadingStub,
        "openwb-base-alert": AlertStub,
        "openwb-base-select-input": SelectInputStub,
        "openwb-base-button-group-input": ButtonGroupInputStub,
      },
    },
  });
}

function alerts(wrapper, subtype) {
  return wrapper.findAll(`.alert[data-subtype='${subtype}']`);
}

describe("consumers/generic/io_output/consumer.vue", () => {
  it("lists the analog and digital outputs of all I/O devices sorted by ID", () => {
    const options = mountConsumer({}).findAll(".option");
    expect(options.map((option) => option.text())).toEqual([
      "DAC Keller (ID: 1) - AO1 (analog)",
      "DAC Werkstatt (ID: 2) - AO1 (analog)",
      "DAC Werkstatt (ID: 2) - AO2 (analog)",
      "Dimm-Kit (ID: 3) - DO1 (digital)",
      "Dimm-Kit (ID: 3) - DO2 (digital)",
      "AddOn (ID: 4) - LED1 (digital)",
    ]);
    expect(options.map((option) => option.attributes("data-value"))).toEqual([
      "1/analog/AO1",
      "2/analog/AO1",
      "2/analog/AO2",
      "3/digital/DO1",
      "3/digital/DO2",
      "4/digital/LED1",
    ]);
  });

  it("does not list I/O devices without outputs", () => {
    expect(mountConsumer({}).text()).not.toContain("EEBus");
  });

  it("selects the configured output", () => {
    const analog = mountConsumer({ io_device: 2, output_type: "analog", output: "AO2" });
    expect(analog.find(".select-input").attributes("data-value")).toBe("2/analog/AO2");
    const digital = mountConsumer({ io_device: 4, output_type: "digital", output: "LED1" });
    expect(digital.find(".select-input").attributes("data-value")).toBe("4/digital/LED1");
    expect(alerts(digital, "warning")).toHaveLength(0);
    expect(alerts(digital, "danger")).toHaveLength(0);
  });

  it("selects nothing if no output is configured", () => {
    const wrapper = mountConsumer({});
    expect(wrapper.find(".select-input").attributes("data-value")).toBe("null");
    expect(alerts(wrapper, "danger")).toHaveLength(0);
  });

  it("warns if no I/O device with outputs is available", () => {
    const wrapper = mountConsumer({}, undefined, {
      "openWB/system/io/5/config": IO_DEVICES["openWB/system/io/5/config"],
    });
    expect(wrapper.findAll(".option")).toHaveLength(0);
    expect(alerts(wrapper, "warning")).toHaveLength(1);
    expect(alerts(wrapper, "warning")[0].text()).toContain("kein I/O-Gerät mit Ausgängen");
  });

  it("shows an error if the configured output does not exist anymore", () => {
    const missingOutput = mountConsumer({ io_device: 1, output_type: "analog", output: "AO2" });
    expect(alerts(missingOutput, "danger")).toHaveLength(1);
    expect(alerts(missingOutput, "danger")[0].text()).toContain('"AO2"');
    expect(missingOutput.find(".select-input").attributes("data-value")).toBe("null");
    expect(alerts(mountConsumer({ io_device: 9, output_type: "analog", output: "AO1" }), "danger")).toHaveLength(1);
    // der Ausgang existiert nur als analoger, nicht als digitaler Ausgang
    expect(alerts(mountConsumer({ io_device: 1, output_type: "digital", output: "AO1" }), "danger")).toHaveLength(1);
  });

  it("shows the missing output even if no I/O device with outputs is left", () => {
    const wrapper = mountConsumer({ io_device: 1, output_type: "analog", output: "AO1" }, undefined, {});
    expect(alerts(wrapper, "warning")).toHaveLength(1);
    expect(alerts(wrapper, "warning")[0].text()).toContain("kein I/O-Gerät mit Ausgängen");
    expect(alerts(wrapper, "danger")).toHaveLength(1);
    expect(alerts(wrapper, "danger")[0].text()).toContain('"AO1"');
  });

  it("emits I/O device, type and name when an output is selected", () => {
    const wrapper = mountConsumer({});
    wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", "3/digital/DO2");
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: 3, object: "configuration.io_device" }],
      [{ value: "digital", object: "configuration.output_type" }],
      [{ value: "DO2", object: "configuration.output" }],
    ]);
  });

  it("resets the inversion when an analog output is selected", () => {
    const wrapper = mountConsumer({ io_device: 3, output_type: "digital", output: "DO1", invert: true });
    wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", "1/analog/AO1");
    expect(wrapper.emitted("update:configuration")).toContainEqual([{ value: false, object: "configuration.invert" }]);
  });

  it("keeps the inversion when another digital output is selected", () => {
    const wrapper = mountConsumer({ io_device: 3, output_type: "digital", output: "DO1", invert: true });
    wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", "3/digital/DO2");
    expect(wrapper.emitted("update:configuration").map((event) => event[0].object)).not.toContain(
      "configuration.invert",
    );
  });

  it("ignores unknown selections", () => {
    const wrapper = mountConsumer({});
    wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", "9/analog/AO9");
    expect(wrapper.emitted("update:configuration")).toBeUndefined();
  });

  it("offers the inversion for digital outputs only", () => {
    expect(
      mountConsumer({ io_device: 3, output_type: "digital", output: "DO1" }).find(".button-group-input").exists(),
    ).toBe(true);
    expect(
      mountConsumer({ io_device: 1, output_type: "analog", output: "AO1" }).find(".button-group-input").exists(),
    ).toBe(false);
    expect(mountConsumer({}).find(".button-group-input").exists()).toBe(false);
  });

  it("shows and changes the inversion", () => {
    const wrapper = mountConsumer({ io_device: 3, output_type: "digital", output: "DO1", invert: true });
    expect(wrapper.find(".button-group-input").attributes("data-value")).toBe("true");
    expect(wrapper.findAll(".button").map((button) => button.text())).toEqual(["Nein", "Ja"]);
    wrapper.findComponent(ButtonGroupInputStub).vm.$emit("update:modelValue", false);
    expect(wrapper.emitted("update:configuration")).toEqual([[{ value: false, object: "configuration.invert" }]]);
  });

  it.each([
    ["suspendable_tunable", { io_device: 3, output_type: "digital", output: "DO1" }, "Stufenlos regelbar"],
    ["suspendable_onoff", { io_device: 1, output_type: "analog", output: "AO1" }, "Schaltbar (Ein/Aus)"],
    ["continuous", { io_device: 1, output_type: "analog", output: "AO1" }, "Dauerverbraucher"],
  ])("shows an error if the output does not fit the usage %s", (usage, output, text) => {
    const wrapper = mountConsumer(output, usage);
    expect(alerts(wrapper, "danger")).toHaveLength(1);
    expect(alerts(wrapper, "danger")[0].text()).toContain(text);
    expect(alerts(wrapper, "warning")).toHaveLength(0);
  });

  it.each([
    ["suspendable_tunable", { io_device: 1, output_type: "analog", output: "AO1" }],
    ["suspendable_onoff", { io_device: 3, output_type: "digital", output: "DO1" }],
    ["continuous", { io_device: 4, output_type: "digital", output: "LED1" }],
    [undefined, { io_device: 3, output_type: "digital", output: "DO1" }],
  ])("shows no error if the output fits the usage %s", (usage, output) => {
    const wrapper = mountConsumer(output, usage);
    expect(alerts(wrapper, "danger")).toHaveLength(0);
    expect(alerts(wrapper, "warning")).toHaveLength(0);
  });

  it("shows no usage error if no output is selected", () => {
    const wrapper = mountConsumer({}, "suspendable_tunable");
    expect(alerts(wrapper, "danger")).toHaveLength(0);
    expect(alerts(wrapper, "warning")).toHaveLength(0);
  });
});
