import { afterEach, describe, expect, it, vi } from "vitest";
import { mount } from "@vue/test-utils";
import { nextTick } from "vue";
import store from "../../store";
import IdentificationConfiguration from "../IdentificationConfiguration.vue";
import OpenwbBaseArrayInput from "../../components/OpenwbBaseArrayInput.vue";
import OpenwbBaseTextInput from "../../components/OpenwbBaseTextInput.vue";
import OpenwbBaseTextarea from "../../components/OpenwbBaseTextarea.vue";
import OpenwbBaseModalDialog from "../../components/OpenwbBaseModalDialog.vue";
import OpenwbBaseAvatar from "../../components/OpenwbBaseAvatar.vue";
import OpenwbBaseTooltip from "../../components/OpenwbBaseTooltip.vue";

const tagTopic = (key) => `openWB/optional/rfid/tags/${key}`;
const slotStub = { template: "<div><slot /></div>" };
let stubCollapsed = false;
const cardStub = {
  setup: () => ({ isCollapsed: () => stubCollapsed }),
  template:
    "<div><div class='stub-head'><slot name='header' /><slot name='actions' :collapsed='isCollapsed()' /></div><slot /></div>",
};
const headingStub = { template: "<div><slot /><slot name='actions' /></div>" };
const settingStub = { props: ["title", "modelValue"], template: "<div>{{ title }}<slot /></div>" };
let wrapper;

function mountView(overrides = {}) {
  store.replaceState({
    mqtt: {
      "openWB/general/extern": false,
      "openWB/optional/rfid/active": true,
      "openWB/chargepoint/template/0": { name: "Standard", valid_tags: ["B2"], disable_after_unplug: false },
      "openWB/vehicle/0/name": "Auto",
      "openWB/vehicle/0/color": "#ff0000",
      "openWB/vehicle/0/tag_id": [],
      "openWB/vehicle/0/charge_template": 0,
      [tagTopic("C3")]: { key: "C3", name: "Zoe", comment: "" },
      [tagTopic("A1")]: { key: "A1", name: "anna", comment: "Schlüsselanhänger" },
      [tagTopic("B2")]: { key: "B2", name: "Berta", comment: "" },
      ...overrides,
    },
    local: { savingData: false },
    examples: {},
  });
  wrapper = mount(IdentificationConfiguration, {
    attachTo: document.body,
    global: {
      plugins: [store],
      mixins: [{ methods: { doSubscribe: vi.fn(), doUnsubscribe: vi.fn() } }],
      components: {
        OpenwbBaseArrayInput,
        OpenwbBaseTextInput,
        OpenwbBaseTextarea,
        OpenwbBaseModalDialog,
        OpenwbBaseAvatar,
        OpenwbBaseTooltip,
      },
      stubs: {
        OpenwbBaseCard: cardStub,
        OpenwbBaseAlert: slotStub,
        OpenwbBaseHeading: headingStub,
        OpenwbBaseButtonGroupInput: settingStub,
        OpenwbBaseSelectInput: settingStub,
        OpenwbBaseNumberInput: settingStub,
        OpenwbBaseSubmitButtons: true,
      },
    },
  });
  return wrapper;
}

const idTagCards = () =>
  wrapper
    .findAll("[collapsed='true']")
    .filter((card) => card.findAll("[collapsed='true']").length === 0 && /^(anna|Berta|Zoe) \(/.test(card.text()));
const modal = () => wrapper.findComponent(OpenwbBaseModalDialog);
const addAvatar = () => wrapper.findAllComponents(OpenwbBaseAvatar).find((avatar) => avatar.classes("bg-success"));
const modalInput = (title) =>
  modal()
    .findAllComponents(OpenwbBaseTextInput)
    .find((input) => input.props("title") === title);

const modalComment = () => modal().findComponent(OpenwbBaseTextarea).find("textarea");

async function fillNewTag(key, name, comment = "") {
  await addAvatar().trigger("click");
  await modalInput("ID-Tag").find("input").setValue(key);
  await modalInput("Name").find("input").setValue(name);
  await modalComment().setValue(comment);
}

afterEach(() => {
  stubCollapsed = false;
  wrapper?.unmount();
});

describe("Identification configuration - ID tags", () => {
  it("subscribes to and publishes the stored tags", () => {
    mountView();
    expect(wrapper.vm.mqttTopicsToSubscribe).toContain("openWB/optional/rfid/tags/+");
    expect(wrapper.vm.mqttTopicsToPublish).toContain("openWB/optional/rfid/tags/+");
  });

  it("offers the tags sorted by name as 'Name (ID-Tag)' in all selections", () => {
    mountView();
    const expected = [
      { value: "A1", label: "anna (A1)" },
      { value: "B2", label: "Berta (B2)" },
      { value: "C3", label: "Zoe (C3)" },
    ];
    const arrayInputs = wrapper.findAllComponents(OpenwbBaseArrayInput);
    expect(arrayInputs.length).toBe(2);
    arrayInputs.forEach((input) => expect(input.props("validElements")).toEqual(expected));
  });

  it("removes already assigned tags from the selection and shows names for them", () => {
    mountView();
    const templateInput = wrapper.findAllComponents(OpenwbBaseArrayInput)[0];
    const options = templateInput.findAll("option").map((option) => option.text());
    expect(options).toContain("anna (A1)");
    expect(options).not.toContain("Berta (B2)");
    expect(templateInput.text()).toContain("Berta (B2)");
  });

  it("lists each tag in a collapsed card titled 'Name (ID-Tag)' in alphabetical order", () => {
    mountView();
    const cards = idTagCards();
    expect(cards.map((card) => card.text())).toEqual([
      expect.stringMatching(/^anna \(A1\)/),
      expect.stringMatching(/^Berta \(B2\)/),
      expect.stringMatching(/^Zoe \(C3\)/),
    ]);
    cards.forEach((card) => {
      expect(card.attributes("collapsed")).toBe("true");
      expect(card.find("svg[data-icon='tag']").exists()).toBe(true);
    });
  });

  it("shows only the comment as plain text inside the card", () => {
    mountView();
    const cards = idTagCards();
    expect(cards[0].find("p").text()).toBe("Schlüsselanhänger");
    expect(cards[1].find("p").text()).toBe("Kein Kommentar hinterlegt.");
    expect(cards[0].findAll("input").length).toBe(0);
  });

  it("shows the matching icons in the card headers", () => {
    mountView();
    const header = (title) => wrapper.findAll("[collapsed='true']").find((card) => card.text().startsWith(title));
    expect(header("ID-Tags").find("svg[data-icon='tags']").exists()).toBe(true);
    expect(header("Ladepunkt-Profile").find("svg[data-icon='charging-station']").exists()).toBe(true);
    expect(header("Ladepunkt-Profile").find("svg[data-icon='file']").exists()).toBe(true);
    expect(header("Fahrzeuge").find("svg[data-icon='car']").exists()).toBe(true);
  });

  describe("collapsed cards for charge point templates and vehicles", () => {
    const card = (text) =>
      wrapper
        .findAll("[collapsed='true']")
        .find((element) => element.findAll("[collapsed='true']").length === 0 && element.text().startsWith(text));
    const icons = (element) =>
      element
        .find(".stub-head")
        .findAll("svg")
        .map((svg) => svg.attributes("data-icon"));
    const overrides = {
      "openWB/chargepoint/template/1": { name: "Gesperrt", valid_tags: [], disable_after_unplug: true },
      "openWB/vehicle/1/name": "Zweitwagen",
      "openWB/vehicle/1/color": "#00ff00",
      "openWB/vehicle/1/tag_id": ["A1"],
      "openWB/vehicle/1/charge_template": 0,
      "openWB/vehicle/template/charge_template/0": { name: "Standard", load_default: false },
    };

    it("lists every entry as initially collapsed card", () => {
      mountView(overrides);
      ["Standard", "Gesperrt", "Auto", "Zweitwagen"].forEach((name) => expect(card(name)).toBeDefined());
    });

    it("shows the tag icon and the lock only if the lock option is active", () => {
      stubCollapsed = true;
      mountView(overrides);
      expect(icons(card("Standard"))).toEqual(["tag"]);
      expect(icons(card("Gesperrt"))).toEqual(["lock"]);
    });

    it("shows the tag icon for collapsed vehicles with assigned tags", () => {
      stubCollapsed = true;
      mountView(overrides);
      expect(icons(card("Auto")).filter((icon) => icon === "tag")).toEqual([]);
      expect(icons(card("Zweitwagen")).filter((icon) => icon === "tag")).toEqual(["tag"]);
    });

    it("describes the status icons with the tooltip component", () => {
      stubCollapsed = true;
      mountView(overrides);
      const titles = (name) =>
        card(name)
          .find(".stub-head")
          .findAllComponents(OpenwbBaseTooltip)
          .map((tooltip) => tooltip.props("description"));
      expect(titles("Standard")).toEqual(["ID-Tags zugeordnet"]);
      expect(titles("Gesperrt")).toEqual(["Sperre nach Abstecken aktiv"]);
      expect(titles("Zweitwagen")).toEqual(["ID-Tags zugeordnet"]);
    });

    describe("consumers", () => {
      const consumers = {
        "openWB/consumer/0/module": { id: 0, name: "Wärmepumpe", type: "mqtt", color: "#ff8800" },
        "openWB/consumer/0/config": { rfid_enabled: true, valid_tags: ["A1"] },
        "openWB/consumer/1/module": { id: 1, name: "Steckdose", type: "wallbox_socket", color: "#0088ff" },
        "openWB/consumer/1/config": { rfid_enabled: true, valid_tags: [] },
        "openWB/consumer/2/module": { id: 2, name: "Ohne RFID", type: "mqtt", color: "#888888" },
        "openWB/consumer/2/config": { rfid_enabled: false },
      };

      it("lists every RFID consumer as initially collapsed card with a plug icon", () => {
        mountView(consumers);
        expect(card("Wärmepumpe")).toBeDefined();
        expect(card("Steckdose")).toBeDefined();
        expect(card("Ohne RFID")).toBeUndefined();
        expect(icons(card("Wärmepumpe"))).toContain("plug");
      });

      it("shows the tag icon only for collapsed consumers with assigned tags", () => {
        stubCollapsed = true;
        mountView(consumers);
        expect(icons(card("Wärmepumpe"))).toEqual(["plug", "tag"]);
        expect(icons(card("Steckdose"))).toEqual(["plug"]);
      });

      it("hides the tag icon when the card is expanded", () => {
        mountView(consumers);
        expect(icons(card("Wärmepumpe"))).toEqual(["plug"]);
      });
    });

    it("hides the status icons when the card is expanded", () => {
      mountView(overrides);
      expect(icons(card("Gesperrt"))).not.toContain("lock");
      expect(icons(card("Zweitwagen"))).not.toContain("tag");
    });
  });

  it("opens the modal with the plus action of the card", async () => {
    mountView();
    expect(modal().props("show")).toBe(false);
    await addAvatar().trigger("click");
    expect(modal().props("show")).toBe(true);
    expect(modalInput("ID-Tag").find("input").attributes("required")).toBeDefined();
    expect(modalInput("Name").find("input").attributes("required")).toBeDefined();
    expect(modalComment().attributes("required")).toBeUndefined();
    expect(modalComment().attributes("rows")).toBe("5");
    expect(modal().findAllComponents(OpenwbBaseTextInput).length).toBe(2);
  });

  it.each([
    ["secondary", { "openWB/general/extern": true }],
    ["inactive", { "openWB/optional/rfid/active": false }],
  ])("hides the plus action on %s", (name, overrides) => {
    mountView(overrides);
    expect(addAvatar()).toBeUndefined();
  });

  it("adds a new tag with the tag as key on confirm", async () => {
    mountView();
    await fillNewTag("D4", " Dora ", "Test");
    expect(modal().props("buttons")[0].disabled).toBe(false);
    await modal().vm.$emit("modal-result", "confirm");
    expect(store.state.mqtt[tagTopic("D4")]).toEqual({ key: "D4", name: "Dora", comment: "Test" });
    expect(wrapper.vm.idTagOptions.map((option) => option.label)).toContain("Dora (D4)");
    expect(modal().props("show")).toBe(false);
  });

  it("discards the input when the modal is closed", async () => {
    mountView();
    await fillNewTag("D4", "Dora");
    modal().vm.$emit("modal-result", "close");
    expect(tagTopic("D4") in store.state.mqtt).toBe(false);
    await addAvatar().trigger("click");
    expect(wrapper.vm.modalIdTag).toEqual({ key: "", name: "", comment: "" });
  });

  it.each([
    ["A1", "bereits angelegt"],
    ["a/b", "nicht enthalten"],
    ["a+b", "nicht enthalten"],
    ["a#b", "nicht enthalten"],
    [" a", "Leerzeichen"],
  ])("rejects the invalid tag %s", async (key, message) => {
    mountView();
    await fillNewTag(key, "Name");
    expect(wrapper.vm.modalIdTagKeyError).toContain(message);
    expect(modal().props("buttons")[0].disabled).toBe(true);
    modal().vm.$emit("modal-result", "confirm");
    expect(tagTopic(key) in store.state.mqtt && store.state.mqtt[tagTopic(key)]?.name === "Name").toBe(false);
  });

  it("requires a name for a new tag", async () => {
    mountView();
    await fillNewTag("D4", "  ");
    expect(modal().props("buttons")[0].disabled).toBe(true);
  });

  it("accepts wildcard patterns as tag", async () => {
    mountView();
    await fillNewTag("WVW*", "VW Gruppe");
    expect(modal().props("buttons")[0].disabled).toBe(false);
  });

  describe("focus", () => {
    it("focuses the ID tag field when adding", async () => {
      mountView();
      await addAvatar().trigger("click");
      await nextTick();
      expect(document.activeElement).toBe(modalInput("ID-Tag").find("input").element);
    });

    it("focuses the name field when editing because the ID tag is fixed", async () => {
      mountView();
      await wrapper
        .findAllComponents(OpenwbBaseAvatar)
        .find((avatar) => avatar.classes("bg-warning"))
        .trigger("click");
      await nextTick();
      expect(document.activeElement).toBe(modalInput("Name").find("input").element);
    });
  });

  describe("editing", () => {
    const editAvatars = () =>
      wrapper.findAllComponents(OpenwbBaseAvatar).filter((avatar) => avatar.classes("bg-warning"));

    it("opens the modal with the values of the tag and a fixed ID tag", async () => {
      mountView();
      await editAvatars()[0].trigger("click");
      expect(modal().props("show")).toBe(true);
      expect(modal().props("title")).toBe("ID-Tag bearbeiten");
      expect(modal().props("buttons")[0].text).toBe("Speichern");
      expect(modalInput("ID-Tag").find("input").element.value).toBe("A1");
      expect(modalInput("ID-Tag").find("input").attributes("disabled")).toBeDefined();
      expect(modalInput("Name").find("input").element.value).toBe("anna");
      expect(modalComment().element.value).toBe("Schlüsselanhänger");
      expect(modal().props("buttons")[0].disabled).toBe(false);
    });

    it("does not change the tag while editing and saves it on confirm", async () => {
      mountView();
      await editAvatars()[0].trigger("click");
      await modalInput("Name").find("input").setValue("Zora");
      await modalComment().setValue("neu");
      expect(store.state.mqtt[tagTopic("A1")].name).toBe("anna");
      expect(wrapper.vm.idTagOptions.map((option) => option.value)).toEqual(["A1", "B2", "C3"]);
      await modal().vm.$emit("modal-result", "confirm");
      expect(store.state.mqtt[tagTopic("A1")]).toEqual({ key: "A1", name: "Zora", comment: "neu" });
      expect(wrapper.vm.idTagOptions.map((option) => option.value)).toEqual(["B2", "C3", "A1"]);
      expect(modal().props("show")).toBe(false);
    });

    it("discards the changes when the modal is closed", async () => {
      mountView();
      await editAvatars()[0].trigger("click");
      await modalInput("Name").find("input").setValue("Zora");
      await modal().vm.$emit("modal-result", "close");
      expect(store.state.mqtt[tagTopic("A1")].name).toBe("anna");
    });

    it("requires a name when editing", async () => {
      mountView();
      await editAvatars()[0].trigger("click");
      await modalInput("Name").find("input").setValue("");
      expect(modal().props("buttons")[0].disabled).toBe(true);
    });

    it("switches back to adding after editing", async () => {
      mountView();
      await editAvatars()[0].trigger("click");
      await modal().vm.$emit("modal-result", "close");
      await addAvatar().trigger("click");
      expect(modal().props("title")).toBe("ID-Tag hinzufügen");
      expect(modalInput("ID-Tag").find("input").attributes("disabled")).toBeUndefined();
      expect(modalInput("ID-Tag").find("input").element.value).toBe("");
    });
  });

  it("marks a removed tag for deletion and hides it", async () => {
    mountView();
    const trash = wrapper.findAllComponents(OpenwbBaseAvatar).filter((avatar) => avatar.classes("bg-danger"));
    await trash[0].trigger("click");
    expect(tagTopic("A1") in store.state.mqtt).toBe(true);
    expect(store.state.mqtt[tagTopic("A1")]).toBeUndefined();
    expect(wrapper.vm.idTagOptions.map((option) => option.value)).toEqual(["B2", "C3"]);
  });
});
