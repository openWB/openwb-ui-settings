import { describe, it, expect } from "vitest";
import OpenwbIoModbusOutputDevice from "../io_devices/OpenwbIoModbusOutputDevice.vue";
import { ButtonGroupInputStub, SelectInputStub, analogOutputs, mountIoDevice } from "./ioDeviceStubs.js";

const MODELS = [
  { value: "Single", text: "Single", analogOutputs: [{ name: "AO1", signal: "voltage" }] },
  { value: "Current", text: "Current", analogOutputs: [{ name: "AO1", signal: "current" }] },
  {
    value: "Dual",
    text: "Dual",
    analogOutputs: [
      { name: "AO1", signal: "voltage" },
      { name: "AO2", signal: "voltage" },
    ],
    digitalOutputs: ["DO1", "DO2", "DO3", "DO4"],
    hints: ["Hinweis zur Versorgung", "Hinweis zu DO1 und DO2"],
  },
  {
    value: "Mixed",
    text: "Mixed",
    analogOutputs: [
      { name: "AO1", signal: "voltage" },
      { name: "AO2", signal: "current" },
    ],
  },
];

function mountDevice(configuration, options = {}) {
  return mountIoDevice(OpenwbIoModbusOutputDevice, configuration, { ...options, props: { models: MODELS } });
}

function output(wrapper, name) {
  return wrapper.find(`.button-group-input[data-title='Ausgang ${name}: Wertebereich']`);
}

describe("io_devices/OpenwbIoModbusOutputDevice.vue", () => {
  it("offers the given models", () => {
    const values = mountDevice({ model: "Single" })
      .findAll(".option")
      .map((option) => option.text());
    expect(values).toEqual(["Single", "Current", "Dual", "Mixed"]);
  });

  it("shows the intro only if it is provided", () => {
    expect(mountDevice({ model: "Single" }).text()).not.toContain("Einleitung");
    expect(mountDevice({ model: "Single" }, { slots: { intro: "Einleitung" } }).text()).toContain("Einleitung");
  });

  it("shows the hint of the device for the model", () => {
    const text = mountDevice({ model: "Single" }, { slots: { "model-help": "Hinweis des Geräts" } }).text();
    expect(text).toContain("Hinweis des Geräts");
    expect(text).toContain("werden nach dem Speichern automatisch übernommen");
  });

  it("lists the single analog output of a model with one analog output", () => {
    const items = analogOutputs(mountDevice({ model: "Single" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual(["Ausgang AO1: Wertebereich"]);
  });

  it("lists both analog outputs of a model with two analog outputs", () => {
    const items = analogOutputs(mountDevice({ model: "Dual" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual([
      "Ausgang AO1: Wertebereich",
      "Ausgang AO2: Wertebereich",
    ]);
  });

  it("lists no analog outputs without a valid model", () => {
    expect(analogOutputs(mountDevice({ model: undefined }))).toHaveLength(0);
    expect(analogOutputs(mountDevice({ model: "unbekannt" }))).toHaveLength(0);
  });

  it("shows the topic for manual control per output", () => {
    const items = analogOutputs(mountDevice({ model: "Dual" }, { id: 7 }));
    expect(items[0].text()).toContain("openWB/set/system/io/7/set/manual/analog_output/AO1");
    expect(items[1].text()).toContain("openWB/set/system/io/7/set/manual/analog_output/AO2");
  });

  it("offers standard and full range as buttons", () => {
    const voltage = analogOutputs(mountDevice({ model: "Single" }))[0];
    expect(voltage.findAll(".button").map((button) => button.text())).toEqual(["Standard (1-10V)", "Komplett (0-10V)"]);
    const current = analogOutputs(mountDevice({ model: "Current" }))[0];
    expect(current.findAll(".button").map((button) => button.text())).toEqual([
      "Standard (4-20mA)",
      "Komplett (0-20mA)",
    ]);
  });

  it("uses the standard range unless the output is set to the full range", () => {
    const items = analogOutputs(mountDevice({ model: "Dual", full_signal_range: { AO1: false, AO2: true } }));
    expect(items.map((item) => item.attributes("data-value"))).toEqual(["false", "true"]);
    expect(analogOutputs(mountDevice({ model: "Dual" })).map((item) => item.attributes("data-value"))).toEqual([
      "false",
      "false",
    ]);
  });

  it("describes the value range of the selected range for voltage outputs", () => {
    const standard = analogOutputs(mountDevice({ model: "Single", full_signal_range: { AO1: false } }))[0];
    expect(standard.text()).toContain("0 entspricht 1V, 100 entspricht 10V");
    expect(standard.text()).toContain("entspricht 5,5V");
    const full = analogOutputs(mountDevice({ model: "Single", full_signal_range: { AO1: true } }))[0];
    expect(full.text()).toContain("0 entspricht 0V, 100 entspricht 10V");
    expect(full.text()).toContain("entspricht 5V");
  });

  it("describes the value range of the selected range for current outputs", () => {
    const standard = analogOutputs(mountDevice({ model: "Current", full_signal_range: { AO1: false } }))[0];
    expect(standard.text()).toContain("0 entspricht 4mA, 100 entspricht 20mA");
    expect(standard.text()).toContain("entspricht 12mA");
    const full = analogOutputs(mountDevice({ model: "Current", full_signal_range: { AO1: true } }))[0];
    expect(full.text()).toContain("0 entspricht 0mA, 100 entspricht 20mA");
    expect(full.text()).toContain("entspricht 10mA");
  });

  it("emits the signal range of the changed output only", () => {
    const wrapper = mountDevice({ model: "Dual", full_signal_range: { AO1: false, AO2: false } });
    wrapper.findAllComponents(ButtonGroupInputStub)[1].vm.$emit("update:modelValue", true);
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: true, object: "configuration.full_signal_range.AO2" }],
    ]);
  });

  describe("with analog outputs of different types", () => {
    it("offers the range of each output in its own unit", () => {
      const wrapper = mountDevice({ model: "Mixed" });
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
      const wrapper = mountDevice({ model: "Mixed", full_signal_range: { AO1: false, AO2: false } });
      expect(output(wrapper, "AO1").text()).toContain("0 entspricht 1V, 100 entspricht 10V");
      expect(output(wrapper, "AO2").text()).toContain("0 entspricht 4mA, 100 entspricht 20mA");
      expect(output(wrapper, "AO2").text()).not.toContain("10V");
    });

    it("uses the signal range of each output independently", () => {
      const wrapper = mountDevice({ model: "Mixed", full_signal_range: { AO1: false, AO2: true } });
      expect(output(wrapper, "AO1").text()).toContain("0 entspricht 1V");
      expect(output(wrapper, "AO2").text()).toContain("0 entspricht 0mA");
      expect(output(wrapper, "AO2").text()).toContain("entspricht 10mA");
    });
  });

  describe("additional outputs and hints", () => {
    it("lists the digital outputs of a model", () => {
      const text = mountDevice({ model: "Dual" }).text();
      expect(text).toContain("Weitere Ausgänge dieses Modells");
      expect(text).toContain("Digitale Ausgänge: DO1, DO2, DO3, DO4");
      expect(text).not.toContain("Eingänge");
    });

    it("shows the hints of a model", () => {
      const text = mountDevice({ model: "Dual" }).text();
      expect(text).toContain("Hinweise zum Modell");
      expect(text).toContain("Hinweis zur Versorgung");
      expect(text).toContain("Hinweis zu DO1 und DO2");
    });

    it.each(["Single", "Current", "Mixed"])("shows no additional outputs or hints for %s", (model) => {
      const text = mountDevice({ model }).text();
      expect(text).not.toContain("Weitere Ausgänge");
      expect(text).not.toContain("Hinweise zum Modell");
      expect(text).not.toContain("Digitale");
    });
  });

  describe("when the model is changed", () => {
    function changeModel(configuration, model) {
      const wrapper = mountDevice(configuration);
      wrapper.findComponent(SelectInputStub).vm.$emit("update:modelValue", model);
      return Object.fromEntries(wrapper.emitted("update:configuration").map(([event]) => [event.object, event.value]));
    }

    it("adapts the outputs to the new model", () => {
      const events = changeModel({ model: "Single", full_signal_range: { AO1: false } }, "Dual");
      expect(events["configuration.model"]).toBe("Dual");
      expect(events.output).toEqual({
        analog: { AO1: 0, AO2: 0 },
        digital: { DO1: false, DO2: false, DO3: false, DO4: false },
      });
      expect(events.input).toBeUndefined();
    });

    it("removes the outputs that the new model does not have", () => {
      const events = changeModel({ model: "Dual", full_signal_range: { AO1: false, AO2: false } }, "Single");
      expect(events.output).toEqual({ analog: { AO1: 0 }, digital: {} });
    });

    it("sets the standard range for outputs that are new in the model", () => {
      const events = changeModel({ model: "Single", full_signal_range: { AO1: true } }, "Dual");
      expect(events["configuration.full_signal_range.AO2"]).toBe(false);
    });

    it("does not touch the signal range of outputs that exist in the new model", () => {
      const events = changeModel({ model: "Single", full_signal_range: { AO1: true } }, "Dual");
      expect(Object.keys(events)).not.toContain("configuration.full_signal_range.AO1");
      expect(Object.keys(events)).not.toContain("configuration.full_signal_range");
    });

    it("removes the signal range of outputs that the new model does not have", () => {
      const events = changeModel({ model: "Dual", full_signal_range: { AO1: true, AO2: true } }, "Single");
      expect(Object.keys(events)).toContain("configuration.full_signal_range.AO2");
      expect(events["configuration.full_signal_range.AO2"]).toBeUndefined();
      expect(Object.keys(events)).not.toContain("configuration.full_signal_range.AO1");
    });

    it("sets the standard range for all outputs if no signal range is configured yet", () => {
      const events = changeModel({ model: "Single" }, "Dual");
      expect(events["configuration.full_signal_range.AO1"]).toBe(false);
      expect(events["configuration.full_signal_range.AO2"]).toBe(false);
    });

    it("only changes the model if it is unknown", () => {
      expect(changeModel({ model: "Single" }, "unbekannt")).toEqual({ "configuration.model": "unbekannt" });
    });
  });
});
