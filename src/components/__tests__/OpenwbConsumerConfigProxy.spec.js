import { describe, it, expect, vi } from "vitest";
import { flushPromises, mount } from "@vue/test-utils";
import OpenwbConsumerConfigProxy from "../consumers/OpenwbConsumerConfigProxy.vue";

function consumer(type = "dac") {
  return { id: 1, vendor: "generic", type: type, configuration: { ip_address: "192.168.0.1" } };
}

async function mountProxy() {
  const wrapper = mount(OpenwbConsumerConfigProxy, {
    props: { consumer: consumer() },
    global: {
      stubs: {
        "openwb-base-heading": true,
        "openwb-base-alert": true,
        "openwb-base-text-input": true,
        "openwb-base-number-input": true,
        "openwb-base-select-input": true,
        "openwb-base-button-group-input": true,
      },
    },
  });
  await vi.waitFor(() => expect(wrapper.find(".consumer-generic-dac").exists()).toBe(true));
  return wrapper;
}

describe("OpenwbConsumerConfigProxy.vue", () => {
  it("loads the configuration component of the consumer", async () => {
    const wrapper = await mountProxy();
    expect(wrapper.find(".consumer-generic-dac").exists()).toBe(true);
  });

  it("keeps the configuration component when the consumer is updated", async () => {
    const wrapper = await mountProxy();
    const element = wrapper.find(".consumer-generic-dac").element;

    // der Store liefert bei jeder Änderung neue Objekte, auch wenn sich Hersteller und Typ nicht ändern
    for (let i = 0; i < 3; i++) {
      await wrapper.setProps({ consumer: consumer() });
      await flushPromises();
    }

    expect(wrapper.find(".consumer-generic-dac").element).toBe(element);
  });

  it("loads another configuration component if the type changes", async () => {
    const wrapper = await mountProxy();

    await wrapper.setProps({ consumer: consumer("http") });

    await vi.waitFor(() => expect(wrapper.find(".consumer-generic-dac").exists()).toBe(false));
    await vi.waitFor(() => expect(wrapper.find(".consumer-generic-http").exists()).toBe(true));
  });

  it("subscribes the topics of a configuration component only once when the consumer is updated", async () => {
    const doSubscribe = vi.fn();
    const doUnsubscribe = vi.fn();
    const wrapper = mount(OpenwbConsumerConfigProxy, {
      props: {
        consumer: { ...consumer("io_output"), configuration: { io_device: null, output_type: null, output: null } },
      },
      global: {
        mocks: { $store: { state: { mqtt: {} } } },
        mixins: [{ methods: { doSubscribe, doUnsubscribe } }],
        stubs: {
          "openwb-base-heading": true,
          "openwb-base-alert": true,
          "openwb-base-select-input": true,
          "openwb-base-button-group-input": true,
        },
      },
    });
    await vi.waitFor(() => expect(wrapper.find(".consumer-generic-io-output").exists()).toBe(true));

    for (let i = 0; i < 3; i++) {
      await wrapper.setProps({
        consumer: { ...consumer("io_output"), configuration: { io_device: null, output_type: null, output: null } },
      });
      await flushPromises();
    }

    expect(doSubscribe).toHaveBeenCalledTimes(1);
    expect(doUnsubscribe).not.toHaveBeenCalled();
  });
});
