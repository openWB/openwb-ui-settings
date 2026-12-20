import { describe, it, expect } from "vitest";
import { shallowMount } from "@vue/test-utils";
import FlexibleTariffEnergyCharts from "../electricity_pricing/flexible_tariffs/energycharts/flexible_tariff.vue";

const items = [
  { name: "Stromsteuer", price: 0.0000205 },
  { name: "Netzentgelt (Arbeitspreis)", price: 0.0000672 },
  { name: "Beschaffung und Vertrieb", price: 0.000021 },
];

function mountTariff(configuration, gridFee = { type: null }) {
  return shallowMount(FlexibleTariffEnergyCharts, {
    props: {
      flexibleTariff: {
        type: "energycharts",
        configuration: { country: "DE-LU", surcharge: 0, net: true, ...configuration },
      },
    },
    global: { mocks: { $store: { state: { mqtt: { "openWB/optional/ep/grid_fee/provider": gridFee } } } } },
  });
}

describe("flexible_tariffs/energycharts/flexible_tariff.vue", () => {
  it("sums all items without grid fee module", () => {
    expect(mountTariff({ surcharge_itemized: true, surcharge_items: items }).vm.itemizedSum).toBeCloseTo(0.0001087, 10);
  });

  it("leaves the grid fee to the grid fee module", () => {
    const gridFee = { type: "fixed_hours", configuration: { default_price: 0.0000696 } };
    const wrapper = mountTariff({ surcharge_itemized: true, surcharge_items: items }, gridFee);
    expect(wrapper.vm.itemizedSum).toBeCloseTo(0.0000415, 10);
    expect(wrapper.vm.itemPrice(items[1])).toBe(0.0000696);
  });

  it("offers itemized entry only for Germany", () => {
    const wrapper = mountTariff({ country: "AT", surcharge_itemized: true, surcharge_items: items });
    expect(wrapper.vm.itemized).toBe(false);
  });

  it("stores the items and their sum when switching to itemized", () => {
    const wrapper = mountTariff({ surcharge: 0.0001, surcharge_items: items });
    wrapper.vm.updateItemized(true);
    expect(wrapper.emitted("update:configuration")).toEqual([
      [{ value: true, object: "configuration.surcharge_itemized" }],
      [{ value: items, object: "configuration.surcharge_items" }],
      [{ value: 0.0001087, object: "configuration.surcharge" }],
    ]);
  });
});
