import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { shallowMount } from "@vue/test-utils";
import store from "../../store";
import ChargeLog from "../ChargeLog.vue";

const entry = {
  chargepoint: { id: 3, name: "Carport", imported_at_start: 1000, imported_at_end: 13340 },
  vehicle: { id: 1, name: "ID.4", chargemode: "pv_charging", prio: false },
  time: { begin: "12/01/2026, 10:00:00", end: "12/01/2026, 12:00:00", time_charged: "2:00" },
  data: { imported_since_mode_switch: 12340, costs: 3.5 },
};
let wrapper;

beforeEach(() => {
  store.replaceState({
    mqtt: {
      "openWB/general/charge_log_data_config": { time_begin: true, time_end: false },
      "openWB/general/charge_log_templates": [
        { name: "Dienstwagen", columns: ["data_costs", "time_begin"], vehicles: [1], price: null },
        { name: "Privat", columns: ["time_begin"], vehicles: [2], price: null },
      ],
      "openWB/vehicle/1/info": { license_plate: "BO-ET 123E" },
      "openWB/log/undefined/data": { entries: [entry], totals: { costs: 3.5 } },
    },
    local: {},
  });
  wrapper = shallowMount(ChargeLog, {
    global: {
      plugins: [store],
      mixins: [{ methods: { doSubscribe: vi.fn(), doUnsubscribe: vi.fn() } }],
      config: { compilerOptions: { isCustomElement: (tag) => tag.startsWith("openwb-") } },
    },
  });
});

afterEach(() => wrapper.unmount());

describe("ChargeLog", () => {
  it("prefers the logged license plate over the configured one", () => {
    expect(wrapper.vm.chargeLogDataset[0].vehicle_license_plate).toBe("BO-ET 123E");
    store.state.mqtt["openWB/log/undefined/data"] = {
      entries: [{ ...entry, vehicle: { ...entry.vehicle, license_plate: "BO-AL 1E" } }],
    };
    expect(wrapper.vm.chargeLogDataset[0].vehicle_license_plate).toBe("BO-AL 1E");
  });

  it("sets the date range by month and clears the month for other ranges", () => {
    wrapper.vm.chargeLogDate = "2028-02";
    expect(wrapper.vm.chargeLogRequestData).toMatchObject({ start_date: "2028-02-01", end_date: "2028-02-29" });
    expect(wrapper.vm.chargeLogDate).toBe("2028-02");
    wrapper.vm.chargeLogRequestData.end_date = "2028-03-05";
    expect(wrapper.vm.chargeLogDate).toBe("");
  });

  it("exports only visible columns", () => {
    const fields = wrapper.vm.visibleColumns.map((column) => column.field);
    expect(fields).toContain("time_begin");
    expect(fields).not.toContain("time_end");
  });

  it("uses columns and vehicles of the selected template", () => {
    wrapper.vm.selectTemplate(0);
    expect(wrapper.vm.visibleColumns.map((column) => column.field)).toEqual(["time_begin", "data_costs"]);
    expect(wrapper.vm.chargeLogRequestData.filter.vehicle.id).toEqual([1]);
    expect(wrapper.vm.chargeLogDataset).toEqual([]);
  });

  it("shows the hint only if no vehicle is selected", async () => {
    const hint = () => wrapper.html().includes("Es ist kein Fahrzeug ausgewählt");
    expect(hint()).toBe(false);
    store.state.mqtt["openWB/general/charge_log_templates"][0].vehicles = [];
    wrapper.vm.selectTemplate(0);
    await wrapper.vm.$nextTick();
    expect(hint()).toBe(true);
    wrapper.vm.chargeLogRequestData.filter.vehicle.id = [1];
    await wrapper.vm.$nextTick();
    expect(hint()).toBe(false);
  });

  it("adds, changes and deletes templates", () => {
    const topic = "openWB/general/charge_log_templates";
    const names = () => store.state.mqtt[topic].map((template) => template.name);
    const template = { name: "Firma B", columns: ["time_end"], vehicles: [3], price: 0.00034 };
    wrapper.vm.saveTemplate(template, true);
    expect(names()).toEqual(["Dienstwagen", "Privat", "Firma B"]);
    expect(wrapper.vm.template).toEqual(template);
    expect(wrapper.vm.visibleColumns.map((column) => column.field)).toEqual(["time_end"]);
    expect(wrapper.vm.chargeLogRequestData.filter.vehicle.id).toEqual([3]);
    wrapper.vm.selectTemplate(1);
    wrapper.vm.saveTemplate({ ...template, name: "Privat 2" }, false);
    expect(names()).toEqual(["Dienstwagen", "Privat 2", "Firma B"]);
    wrapper.vm.deleteTemplate();
    expect(names()).toEqual(["Dienstwagen", "Firma B"]);
    expect(wrapper.vm.template).toBeUndefined();
    expect(wrapper.vm.chargeLogRequestData.filter.vehicle.id).toEqual([]);
    expect(wrapper.emitted("save")).toEqual([[[topic]], [[topic]], [[topic]]]);
  });

  it("calculates the costs with the fixed price of the template only", () => {
    const logData = { entries: [entry, entry], totals: { costs: 7 } };
    store.state.mqtt["openWB/general/charge_log_templates"][0].price = 0.00034;
    store.state.mqtt["openWB/log/undefined/data"] = logData;
    expect(wrapper.vm.chargeLogTotals[0].costs).toBe(7);
    wrapper.vm.selectTemplate(0);
    store.state.mqtt["openWB/log/undefined/data"] = logData;
    expect(wrapper.vm.chargeLogDataset[0].data_costs).toBe(4.2);
    expect(wrapper.vm.chargeLogTotals[0].costs).toBe(8.4);
  });

  it("rounds half a cent up", () => {
    store.state.mqtt["openWB/general/charge_log_templates"][0].price = 0.000203;
    wrapper.vm.selectTemplate(0);
    expect(wrapper.vm.getFixedCosts({ data: { imported_since_mode_switch: 5000 } })).toBe(1.02);
  });
});
