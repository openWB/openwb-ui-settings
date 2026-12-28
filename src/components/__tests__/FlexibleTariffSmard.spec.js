import { describe, it, expect } from "vitest";
import { shallowMount } from "@vue/test-utils";
import FlexibleTariffSmard from "../electricity_pricing/flexible_tariffs/smard/flexible_tariff.vue";
import OpenwbSurchargeCalculator from "../electricity_pricing/SurchargeCalculator.vue";

const savedItems = [
  { name: "Stromsteuer", price: 0.0000205 },
  { name: "Netzentgelt (Arbeitspreis)", price: 0.0000672 },
  { name: "Beschaffung und Vertrieb", price: 0.000021 },
];

function mountTariff(configuration, gridFee) {
  return shallowMount(FlexibleTariffSmard, {
    global: { mocks: { $store: { state: { mqtt: { "openWB/optional/ep/grid_fee/provider": gridFee } } } } },
    props: {
      flexibleTariff: {
        type: "smard",
        configuration: { surcharge: 0.0001, net: true, tax: 19, price_cap: null, ...configuration },
      },
    },
  });
}

describe("flexible_tariffs/smard/flexible_tariff.vue", () => {
  it("shows the tax only for gross prices", () => {
    expect(mountTariff({ net: true }).find('[title="Mehrwertsteuer"]').exists()).toBe(false);
    expect(mountTariff({ net: false }).find('[title="Mehrwertsteuer"]').exists()).toBe(true);
  });

  it("has no country selection, the data only exists for Germany", () => {
    expect(mountTariff({}).find('[title="Land"]').exists()).toBe(false);
  });

  it("does not change the configuration on mount", () => {
    expect(mountTariff({ surcharge_items: savedItems }).emitted("update:configuration")).toBeUndefined();
  });

  it("offers the surcharge calculator", () => {
    expect(mountTariff({}).findComponent(OpenwbSurchargeCalculator).exists()).toBe(true);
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
});
