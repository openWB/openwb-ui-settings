import { describe, it, expect } from "vitest";
import IoDeviceDac from "../io_devices/dac/io_device.vue";
import { analogOutputs, mountIoDevice } from "./ioDeviceStubs.js";

function mountDac(configuration) {
  return mountIoDevice(IoDeviceDac, configuration);
}

describe("io_devices/dac/io_device.vue", () => {
  it("offers the models of the DAC", () => {
    const values = mountDac({ model: "N4Dac02" })
      .findAll(".option")
      .map((option) => option.text());
    expect(values).toEqual(["N4Dac02", "DA02", "AA02B"]);
  });

  it("describes the DAC", () => {
    const text = mountDac({ model: "N4Dac02" }).text();
    expect(text).toContain("Digital-Analog-Wandler (DAC)");
    expect(text).toContain("0-10V (Spannung) oder 0-20mA (Strom)");
  });

  it.each(["N4Dac02", "DA02"])("offers the voltage range for %s", (model) => {
    const items = analogOutputs(mountDac({ model }));
    expect(items).toHaveLength(1);
    expect(items[0].findAll(".button").map((button) => button.text())).toEqual([
      "Standard (1-10V)",
      "Komplett (0-10V)",
    ]);
  });

  it("offers the current range for AA02B", () => {
    const items = analogOutputs(mountDac({ model: "AA02B" }));
    expect(items).toHaveLength(1);
    expect(items[0].findAll(".button").map((button) => button.text())).toEqual([
      "Standard (4-20mA)",
      "Komplett (0-20mA)",
    ]);
  });

  it("has no digital outputs", () => {
    expect(mountDac({ model: "N4Dac02" }).text()).not.toContain("Digitale");
  });

  it("forwards changes of the configuration", () => {
    const wrapper = mountDac({ model: "N4Dac02", full_signal_range: { AO1: false } });
    wrapper.findComponent({ name: "OpenwbIoModbusOutputDevice" }).vm.$emit("update:configuration", {
      value: true,
      object: "configuration.full_signal_range.AO1",
    });
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: true, object: "configuration.full_signal_range.AO1" }],
    ]);
  });
});
