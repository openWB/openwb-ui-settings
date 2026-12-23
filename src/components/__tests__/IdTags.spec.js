import { describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import store from "../../store";
import ComponentState from "../mixins/ComponentState.vue";
import IdTags from "../mixins/IdTags.vue";

const doSubscribe = vi.fn();
const doUnsubscribe = vi.fn();

function mountWithTags(tags) {
  store.replaceState({ mqtt: tags, local: {}, examples: {} });
  return mount(
    { mixins: [ComponentState, IdTags], template: "<div />" },
    { global: { plugins: [store], mixins: [{ methods: { doSubscribe, doUnsubscribe } }] } },
  );
}

describe("IdTags mixin", () => {
  it("provides sorted 'Name (ID-Tag)' options for the stored tags", () => {
    const wrapper = mountWithTags({
      "openWB/optional/rfid/tags/C3": { key: "C3", name: "Zoe", comment: "" },
      "openWB/optional/rfid/tags/A1": { key: "A1", name: "anna", comment: "" },
      "openWB/optional/rfid/tags/B2": { key: "B2", name: "Berta", comment: "" },
    });
    expect(wrapper.vm.idTagOptions).toEqual([
      { value: "A1", label: "anna (A1)" },
      { value: "B2", label: "Berta (B2)" },
      { value: "C3", label: "Zoe (C3)" },
    ]);
  });

  it("ignores removed tags", () => {
    const wrapper = mountWithTags({
      "openWB/optional/rfid/tags/A1": null,
      "openWB/optional/rfid/tags/B2": undefined,
      "openWB/optional/rfid/tags/C3": { key: "C3", name: "Zoe", comment: "" },
    });
    expect(wrapper.vm.idTagOptions).toEqual([{ value: "C3", label: "Zoe (C3)" }]);
  });

  it("returns no options without stored tags", () => {
    expect(mountWithTags({}).vm.idTagOptions).toEqual([]);
  });

  it("subscribes to the tag topic and unsubscribes on unmount", () => {
    doSubscribe.mockClear();
    doUnsubscribe.mockClear();
    const wrapper = mountWithTags({});
    expect(doSubscribe).toHaveBeenCalledWith(["openWB/optional/rfid/tags/+"]);
    wrapper.unmount();
    expect(doUnsubscribe).toHaveBeenCalledWith(["openWB/optional/rfid/tags/+"]);
  });
});
