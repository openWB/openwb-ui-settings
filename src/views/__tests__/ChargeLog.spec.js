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
});
