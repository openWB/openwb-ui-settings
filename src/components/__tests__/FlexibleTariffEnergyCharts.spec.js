import { describe, it, expect } from "vitest";
import { shallowMount } from "@vue/test-utils";
import FlexibleTariffEnergyCharts from "../electricity_pricing/flexible_tariffs/energycharts/flexible_tariff.vue";
import OpenwbSurchargeCalculator from "../electricity_pricing/SurchargeCalculator.vue";

const savedItems = [
  { name: "Stromsteuer", price: 0.0000205 },
  { name: "Netzentgelt (Arbeitspreis)", price: 0.0000672 },
  { name: "Beschaffung und Vertrieb", price: 0.000021 },
];

function mountTariff(configuration, gridFee) {
  return shallowMount(FlexibleTariffEnergyCharts, {
    global: { mocks: { $store: { state: { mqtt: { "openWB/optional/ep/grid_fee/provider": gridFee } } } } },
    props: {
      flexibleTariff: {
        type: "energycharts",
        configuration: { country: "DE-LU", surcharge: 0.0001, net: true, ...configuration },
      },
    },
  });
}

describe("electricity_pricing/SurchargeCalculator.vue", () => {
  it("shows the saved items", () => {
    const calculator = shallowMount(OpenwbSurchargeCalculator, { props: { savedItems } });
    const ct = Object.fromEntries(calculator.vm.items.map((item) => [item.name, item.ct]));
    expect(ct["Stromsteuer"]).toBe(2.05);
    expect(ct["Netzentgelt (Arbeitspreis)"]).toBe(6.72);
    expect(ct["Konzessionsabgabe"]).toBe(0);
    expect(calculator.vm.result).toBe(10.87);
  });

  it("changes nothing when opened or closed", async () => {
    const calculator = shallowMount(OpenwbSurchargeCalculator, { props: { savedItems } });
    calculator.vm.open = true;
    await calculator.vm.$nextTick();
    calculator.vm.open = false;
    await calculator.vm.$nextTick();
    expect(calculator.emitted("apply")).toBeUndefined();
  });

  it("keeps the inputs when closed and opened again", async () => {
    const calculator = shallowMount(OpenwbSurchargeCalculator, { props: { savedItems: undefined } });
    calculator.vm.open = true;
    calculator.vm.items[0].ct = 2.05;
    calculator.vm.open = false;
    await calculator.vm.$nextTick();
    calculator.vm.open = true;
    expect(calculator.vm.items[0].ct).toBe(2.05);
  });

  it("hides the grid fee and leaves it out of the sum if it is not included in the tariff, keeping its value", async () => {
    const calculator = shallowMount(OpenwbSurchargeCalculator, { props: { savedItems } });
    expect(calculator.vm.result).toBe(10.87);
    await calculator.setProps({ gridFeeIncluded: false });
    expect(calculator.vm.visibleItems.map((item) => item.name)).not.toContain("Netzentgelt (Arbeitspreis)");
    expect(calculator.vm.result).toBe(4.15);
    calculator.vm.apply();
    const [surcharge, items] = calculator.emitted("apply")[0];
    expect(surcharge).toBeCloseTo(0.0000415, 10);
    expect(items.find((item) => item.name === "Netzentgelt (Arbeitspreis)").price).toBeCloseTo(0.0000672, 10);
    await calculator.setProps({ gridFeeIncluded: true });
    expect(calculator.vm.result).toBe(10.87);
  });

  it("applies the sum and the items", () => {
    const calculator = shallowMount(OpenwbSurchargeCalculator, { props: { savedItems } });
    calculator.vm.apply();
    const [surcharge, items] = calculator.emitted("apply")[0];
    expect(surcharge).toBeCloseTo(0.0001087, 10);
    expect(items.find((item) => item.name === "Stromsteuer").price).toBeCloseTo(0.0000205, 10);
    expect(calculator.vm.open).toBe(false);
  });
});

describe("flexible_tariffs/energycharts/flexible_tariff.vue", () => {
  it("does not change the configuration on mount", () => {
    expect(mountTariff({ surcharge_items: savedItems }).emitted("update:configuration")).toBeUndefined();
  });

  it("stores the items and the surcharge when the calculator result is applied", () => {
    const wrapper = mountTariff({});
    wrapper.vm.applySurcharge(0.0001087, savedItems);
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: savedItems, object: "configuration.surcharge_items" }],
      [{ value: 0.0001087, object: "configuration.surcharge" }],
    ]);
  });

  it("passes whether the grid fee is included in the tariff", () => {
    const gridFee = (included) => ({ type: "fixed_hours", configuration: { included_in_tariff: included } });
    expect(mountTariff({}).vm.gridFeeIncluded).toBe(true);
    expect(mountTariff({}, gridFee(true)).vm.gridFeeIncluded).toBe(true);
    expect(mountTariff({}, gridFee(false)).vm.gridFeeIncluded).toBe(false);
  });

  it("offers the calculator only for Germany", () => {
    expect(mountTariff({}).findComponent(OpenwbSurchargeCalculator).exists()).toBe(true);
    expect(mountTariff({ country: "AT" }).findComponent(OpenwbSurchargeCalculator).exists()).toBe(false);
  });
});
