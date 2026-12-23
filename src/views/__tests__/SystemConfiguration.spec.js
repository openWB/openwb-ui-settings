import { describe, expect, it, vi } from "vitest";
import SystemConfiguration from "../SystemConfiguration.vue";

function versionView() {
  const metadata = {
    base_commit: "installed",
    commit: "target",
    tag: "2.3.0-Beta.10",
    reset_required: true,
    ordered_tags: ["2.3.0-Beta.10", "2.3.0-Beta.2"],
    tags: {},
  };
  const mqtt = {
    "openWB/system/current_commit_hash": "installed",
    "openWB/system/available_branches": {
      Beta: { metadata, tags: { "2.3.0-Beta.2": "Beta 2", "2.3.0-Beta.10": "Beta 10" } },
    },
  };
  const view = {
    ...SystemConfiguration.methods,
    $store: { state: { mqtt } },
    get hideBullseyeChannels() {
      return SystemConfiguration.computed.hideBullseyeChannels.call(this);
    },
    get availableUpdateBranches() {
      return SystemConfiguration.computed.availableUpdateBranches.call(this);
    },
    $root: { postClientMessage: vi.fn() },
    canDowngrade: true,
    sendSystemCommand: vi.fn(),
    targetBranch: "Beta",
  };
  return { view, metadata, mqtt };
}

describe("SystemConfiguration version checks", () => {
  it("displays tags in the order sent by Core", () => {
    const { view } = versionView();
    const options = SystemConfiguration.computed.branchTagOptions.call(view);
    expect(options.map(({ value }) => value)).toEqual(["2.3.0-Beta.10", "2.3.0-Beta.2"]);
  });

  it("sends the concrete tag and commit confirmed for the downgrade", () => {
    const { view } = versionView();
    view.requestVersionChange("Beta", "*HEAD*");
    view.resetAcknowledged = true;
    view.confirmDowngrade("downgrade");
    expect(view.sendSystemCommand).toHaveBeenCalledExactlyOnceWith("systemDowngrade", {
      branch: "Beta",
      tag: "2.3.0-Beta.10",
      target_commit: "target",
      reset: true,
    });
  });

  it("refreshes the version list when the result describes a different installed commit", () => {
    const { view, mqtt } = versionView();
    view.requestVersionChange("Beta", "*HEAD*");
    view.resetAcknowledged = true;
    mqtt["openWB/system/current_commit_hash"] = "different-installed";
    view.confirmDowngrade("downgrade");
    expect(view.sendSystemCommand).toHaveBeenCalledExactlyOnceWith("systemFetchVersions");
    expect(view.$root.postClientMessage).toHaveBeenCalledOnce();
    expect(view.pendingDowngrade).toBeNull();
  });

  it("asks for confirmation again when the tag changes even on the same target commit", () => {
    const { view, metadata } = versionView();
    view.requestVersionChange("Beta", "*HEAD*");
    view.resetAcknowledged = true;
    metadata.tag = "2.3.0-Beta.11";
    view.confirmDowngrade("downgrade");
    expect(view.sendSystemCommand).toHaveBeenCalledExactlyOnceWith("systemFetchVersions");
    expect(view.pendingDowngrade).toBeNull();
  });
});
