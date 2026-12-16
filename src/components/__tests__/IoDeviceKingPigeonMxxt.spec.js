import { describe, it, expect } from "vitest";
import IoDeviceKingPigeonMxxt from "../io_devices/king_pigeon_mxxt/io_device.vue";
import { analogOutputs, mountIoDevice } from "./ioDeviceStubs.js";

function mountMxxt(configuration) {
  return mountIoDevice(IoDeviceKingPigeonMxxt, configuration);
}

describe("io_devices/king_pigeon_mxxt/io_device.vue", () => {
  it("offers the models of the series", () => {
    const values = mountMxxt({ model: "M120T" })
      .findAll(".option")
      .map((option) => option.text());
    expect(values).toEqual(["M120T"]);
  });

  it("describes the series and that inputs are not supported", () => {
    const text = mountMxxt({ model: "M120T" }).text();
    expect(text).toContain("King Pigeon MxxT");
    expect(text).toContain("Die Eingänge der Module werden nicht unterstützt");
  });

  it("offers the voltage range for both analog outputs of the M120T", () => {
    const items = analogOutputs(mountMxxt({ model: "M120T" }));
    expect(items.map((item) => item.attributes("data-title"))).toEqual([
      "Ausgang AO1: Wertebereich",
      "Ausgang AO2: Wertebereich",
    ]);
    for (const item of items) {
      expect(item.findAll(".button").map((button) => button.text())).toEqual(["Standard (1-10V)", "Komplett (0-10V)"]);
    }
  });

  it("lists the digital outputs of the M120T", () => {
    expect(mountMxxt({ model: "M120T" }).text()).toContain("Digitale Ausgänge: DO1, DO2, DO3, DO4");
  });

  it("shows the hints for the M120T", () => {
    const text = mountMxxt({ model: "M120T" }).text();
    expect(text).toContain("24-36VDC");
    expect(text).toContain("Impulsausgabe");
  });
});
