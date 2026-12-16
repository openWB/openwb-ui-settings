import { describe, it, expect, vi } from "vitest";
import { h } from "vue";
import { mount } from "@vue/test-utils";
import OpenwbIoDeviceProxy from "../io_devices/OpenwbIoDeviceProxy.vue";

const SlotStub = {
  props: ["subtype"],
  render() {
    return h("div", { class: "stub", "data-subtype": this.subtype }, this.$slots.default ? this.$slots.default() : []);
  },
};

function ioDevice(output, model = "M120T") {
  return {
    id: 3,
    name: "I/O-Gerät",
    type: model === "M120T" ? "king_pigeon_mxxt" : "dac",
    configuration: { model },
    input: { analog: {}, digital: {} },
    output,
  };
}

const M120T_OUTPUT = {
  analog: { AO1: 0, AO2: 0 },
  digital: { DO1: false, DO2: false, DO3: false, DO4: false },
};

async function mountProxy(device) {
  const wrapper = mount(OpenwbIoDeviceProxy, {
    props: { ioDevice: device },
    global: {
      stubs: {
        "openwb-base-heading": SlotStub,
        "openwb-base-alert": SlotStub,
        "openwb-base-copy-to-clipboard": SlotStub,
        "openwb-base-text-input": true,
        "openwb-base-number-input": true,
        "openwb-base-select-input": true,
        "openwb-base-button-group-input": true,
      },
    },
  });
  await vi.waitFor(() => expect(wrapper.find(".io-device-modbus-output").exists()).toBe(true));
  return wrapper;
}

function manualControlAlert(wrapper) {
  return wrapper.findAll(".stub[data-subtype='info']").find((alert) => alert.text().includes("manuell per MQTT"));
}

function topics(alert, heading) {
  const group = alert
    .findAll("div")
    .find((div) => div.find("strong").exists() && div.find("strong").text() === heading);
  return group ? group.findAll("li").map((item) => item.text()) : [];
}

describe("OpenwbIoDeviceProxy.vue", () => {
  it("lists the topics of analog and digital outputs in separate groups", async () => {
    const alert = manualControlAlert(await mountProxy(ioDevice(M120T_OUTPUT)));
    expect(topics(alert, "Analoge Ausgänge")).toEqual([
      "openWB/set/system/io/3/set/manual/analog_output/AO1",
      "openWB/set/system/io/3/set/manual/analog_output/AO2",
    ]);
    expect(topics(alert, "Digitale Ausgänge")).toEqual([
      "openWB/set/system/io/3/set/manual/digital_output/DO1",
      "openWB/set/system/io/3/set/manual/digital_output/DO2",
      "openWB/set/system/io/3/set/manual/digital_output/DO3",
      "openWB/set/system/io/3/set/manual/digital_output/DO4",
    ]);
  });

  it("describes the values of analog and digital outputs", async () => {
    const text = manualControlAlert(await mountProxy(ioDevice(M120T_OUTPUT))).text();
    expect(text).toContain("eine Zahl von 0 bis 100");
    expect(text).toContain("50.5");
    expect(text).toContain("boolean als json oder 0/1");
    expect(text).toContain("false");
  });

  it("mentions consumers as well as actions", async () => {
    const text = manualControlAlert(await mountProxy(ioDevice(M120T_OUTPUT))).text();
    expect(text).toContain("in Aktionen konfiguriert oder von Verbrauchern gesteuert");
  });

  it("shows only the analog group for devices with analog outputs only", async () => {
    const alert = manualControlAlert(await mountProxy(ioDevice({ analog: { AO1: 0 }, digital: {} }, "N4Dac02")));
    expect(topics(alert, "Analoge Ausgänge")).toHaveLength(1);
    expect(alert.text()).not.toContain("Digitale Ausgänge");
    expect(alert.text()).not.toContain("boolean");
  });

  it("shows only the digital group for devices with digital outputs only", async () => {
    const alert = manualControlAlert(await mountProxy(ioDevice({ analog: {}, digital: { DO1: false } })));
    expect(topics(alert, "Digitale Ausgänge")).toHaveLength(1);
    expect(alert.text()).not.toContain("Analoge Ausgänge");
    expect(alert.text()).not.toContain("0 bis 100");
  });

  it("shows no hint for devices without outputs", async () => {
    expect(manualControlAlert(await mountProxy(ioDevice({ analog: {}, digital: {} })))).toBeUndefined();
  });

  it("updates the topics when the outputs of the device change", async () => {
    const wrapper = await mountProxy(ioDevice({ analog: { AO1: 0 }, digital: {} }, "N4Dac02"));
    expect(topics(manualControlAlert(wrapper), "Analoge Ausgänge")).toHaveLength(1);

    await wrapper.setProps({ ioDevice: ioDevice(M120T_OUTPUT) });

    const alert = manualControlAlert(wrapper);
    expect(topics(alert, "Analoge Ausgänge")).toHaveLength(2);
    expect(topics(alert, "Digitale Ausgänge")).toHaveLength(4);
  });
});
