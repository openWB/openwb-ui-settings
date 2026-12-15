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

function analogOutputs(wrapper) {
  return wrapper.findAll(".button-group-input");
}

describe("io_devices/dac/io_device.vue", () => {
  it("offers all models", () => {
    const wrapper = mountDac({ model: "N4Dac02" });
    const values = wrapper.findAll(".option").map((option) => option.text());
    expect(values).toEqual(["N4Dac02", "DA02", "M120T", "AA02B"]);
  });

  it("lists the single analog output of a model with one analog output", () => {
    const items = analogOutputs(mountDac({ model: "DA02" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual(["Ausgang AO1: Wertebereich"]);
  });

  it("lists both analog outputs of the M120T", () => {
    const items = analogOutputs(mountDac({ model: "M120T" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual([
      "Ausgang AO1: Wertebereich",
      "Ausgang AO2: Wertebereich",
    ]);
  });

  it("lists no analog outputs without a valid model", () => {
    expect(analogOutputs(mountDac({ model: undefined }))).toHaveLength(0);
    expect(analogOutputs(mountDac({ model: "unbekannt" }))).toHaveLength(0);
  });

  it("shows the topic for manual control per output", () => {
    const items = analogOutputs(mountDac({ model: "M120T" }, 7));
    expect(items[0].text()).toContain("openWB/set/system/io/7/set/manual/analog_output/AO1");
    expect(items[1].text()).toContain("openWB/set/system/io/7/set/manual/analog_output/AO2");
  });

  it("offers standard and full range as buttons", () => {
    const voltage = analogOutputs(mountDac({ model: "N4Dac02" }))[0];
    expect(voltage.findAll(".button").map((button) => button.text())).toEqual(["Standard (1-10V)", "Komplett (0-10V)"]);
    const current = analogOutputs(mountDac({ model: "AA02B" }))[0];
    expect(current.findAll(".button").map((button) => button.text())).toEqual([
      "Standard (4-20mA)",
      "Komplett (0-20mA)",
    ]);
  });

  it("uses the standard range unless the output is set to the full range", () => {
    const items = analogOutputs(mountDac({ model: "M120T", full_signal_range: { AO1: false, AO2: true } }));
    expect(items.map((item) => item.attributes("data-value"))).toEqual(["false", "true"]);
    expect(analogOutputs(mountDac({ model: "M120T" })).map((item) => item.attributes("data-value"))).toEqual([
      "false",
      "false",
    ]);
  });

  it("describes the value range of the selected range for voltage models", () => {
    const standard = analogOutputs(mountDac({ model: "N4Dac02", full_signal_range: { AO1: false } }))[0];
    expect(standard.text()).toContain("0 entspricht 1V, 100 entspricht 10V");
    expect(standard.text()).toContain("entspricht 5,5V");
    const full = analogOutputs(mountDac({ model: "N4Dac02", full_signal_range: { AO1: true } }))[0];
    expect(full.text()).toContain("0 entspricht 0V, 100 entspricht 10V");
    expect(full.text()).toContain("entspricht 5V");
  });

  it("describes the value range of the selected range for current models", () => {
    const standard = analogOutputs(mountDac({ model: "AA02B", full_signal_range: { AO1: false } }))[0];
    expect(standard.text()).toContain("0 entspricht 4mA, 100 entspricht 20mA");
    expect(standard.text()).toContain("entspricht 12mA");
    const full = analogOutputs(mountDac({ model: "AA02B", full_signal_range: { AO1: true } }))[0];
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

  it("lists the additional outputs of the M120T", () => {
    const text = mountDac({ model: "M120T" }).text();
    expect(text).toContain("Digitale Ausgänge: DO1, DO2, DO3, DO4");
    expect(text).not.toContain("Eingänge");
  });

  it("shows the hints of the M120T", () => {
    const text = mountDac({ model: "M120T" }).text();
    expect(text).toContain("24-36VDC");
    expect(text).toContain("Impulsausgabe");
    expect(text).not.toContain("Messbereich");
  });

  it.each(["N4Dac02", "DA02", "AA02B"])("shows no additional outputs or hints for %s", (model) => {
    const text = mountDac({ model }).text();
    expect(text).not.toContain("Weitere Ausgänge");
    expect(text).not.toContain("Hinweise zum Modell");
    expect(text).not.toContain("Digitale");
  });

  describe("when the model is changed", () => {
    function changeModel(configuration, model) {
      const wrapper = mountDac(configuration);
      wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", model);
      return Object.fromEntries(wrapper.emitted("update:configuration").map(([event]) => [event.object, event.value]));
    }

    it("adapts the outputs to the new model", () => {
      const events = changeModel({ model: "N4Dac02", full_signal_range: { AO1: false } }, "M120T");
      expect(events["configuration.model"]).toBe("M120T");
      expect(events.output).toEqual({
        analog: { AO1: 0, AO2: 0 },
        digital: { DO1: false, DO2: false, DO3: false, DO4: false },
      });
      expect(events.input).toBeUndefined();
    });

    it("removes the outputs that the new model does not have", () => {
      const events = changeModel({ model: "M120T", full_signal_range: { AO1: false, AO2: false } }, "N4Dac02");
      expect(events.output).toEqual({ analog: { AO1: 0 }, digital: {} });
    });

    it("keeps the signal range of outputs that exist in the new model", () => {
      const events = changeModel({ model: "N4Dac02", full_signal_range: { AO1: true } }, "M120T");
      expect(events["configuration.full_signal_range"]).toEqual({ AO1: true, AO2: false });
      const reduced = changeModel({ model: "M120T", full_signal_range: { AO1: true, AO2: true } }, "DA02");
      expect(reduced["configuration.full_signal_range"]).toEqual({ AO1: true });
    });

    it("only changes the model if it is unknown", () => {
      expect(changeModel({ model: "N4Dac02" }, "unbekannt")).toEqual({ "configuration.model": "unbekannt" });
    });
  });
});
