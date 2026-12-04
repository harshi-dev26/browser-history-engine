const { cloneState, runChecks } = require("./checker");
const { Tab } = require("./tab");

class Browser {
  constructor() {
    this.tabs = [new Tab(1)];
    this.activeTabId = 1;
    this.nextTabId = 2;
    this.actionLog = [];
  }

  getState() {
    return {
      tabs: this.tabs.map((tab) => tab.toJSON()),
      activeTabId: this.activeTabId,
      nextTabId: this.nextTabId,
      actionLog: this.actionLog.map((item) => ({ ...item })),
    };
  }

  getActiveTab() {
    return this.tabs.find((tab) => tab.id === this.activeTabId);
  }

  visit(value) {
    return this.runAction("Visit", (tab) => {
      if (typeof value !== "string" || value.trim() === "") {
        throw new Error("Enter a page name using text.");
      }
      const page = value.trim();
      if (page.length > 200) {
        throw new Error("Page names must be 200 characters or fewer.");
      }
      if (tab.currentPage === page) {
        throw new Error("That page is already open in this tab.");
      }
      tab.visit(page);
      return { pageName: page, message: `Visited ${page}.` };
    });
  }

  back() {
    return this.runAction("Back", (tab) => {
      tab.back();
      return { message: `Went back to ${tab.currentPage}.` };
    });
  }

  forward() {
    return this.runAction("Forward", (tab) => {
      tab.forward();
      return { message: `Went forward to ${tab.currentPage}.` };
    });
  }

  openTab() {
    return this.runAction("Open tab", () => {
      if (this.tabs.length >= 10) {
        throw new Error("You can have up to 10 tabs open.");
      }
      const tab = new Tab(this.nextTabId);
      this.nextTabId += 1;
      this.tabs.push(tab);
      this.activeTabId = tab.id;
      return { tabId: tab.id, message: `Opened Tab ${tab.id}.` };
    });
  }

  switchTab(value) {
    return this.runAction("Switch tab", () => {
      const tabId = Number(value);
      if (!Number.isInteger(tabId) || !this.tabs.some((tab) => tab.id === tabId)) {
        throw new Error("That tab does not exist.");
      }
      this.activeTabId = tabId;
      return { tabId, message: `Switched to Tab ${tabId}.` };
    }, { targetTabId: Number(value) });
  }

  nextTab() {
    return this.moveTab("Next tab", 1);
  }

  previousTab() {
    return this.moveTab("Previous tab", -1);
  }

  reset() {
    const before = this.getState();
    const tab = new Tab(this.nextTabId);
    this.tabs = [tab];
    this.activeTabId = tab.id;
    this.nextTabId += 1;
    this.actionLog = [];
    return this.finishAction(before, "Reset", tab.id, {
      success: true,
      message: "Browser reset to one empty tab.",
    });
  }

  rejectAttempt(message, actionName) {
    return this.runAction(actionName || "Rejected request", () => {
      throw new Error(message);
    });
  }

  moveTab(actionName, direction) {
    return this.runAction(actionName, () => {
      if (this.tabs.length === 1) {
        throw new Error("Open another tab before cycling tabs.");
      }
      const currentIndex = this.tabs.findIndex(
        (tab) => tab.id === this.activeTabId,
      );
      const nextIndex =
        (currentIndex + direction + this.tabs.length) % this.tabs.length;
      this.activeTabId = this.tabs[nextIndex].id;
      return { tabId: this.activeTabId, message: `Switched to Tab ${this.activeTabId}.` };
    });
  }

  runAction(type, operation, options = {}) {
    const before = this.getState();
    const tabId = options.targetTabId ?? this.activeTabId;
    const tab = this.tabs.find((item) => item.id === this.activeTabId);
    let outcome;

    try {
      outcome = operation(tab);
      outcome = { success: true, ...outcome };
    } catch (error) {
      outcome = { success: false, message: error.message };
    }

    return this.finishAction(
      before,
      type,
      outcome.tabId ?? tabId,
      outcome,
      outcome.pageName ?? options.pageName,
    );
  }

  finishAction(before, type, tabId, outcome, pageName) {
    if (type === "Reset" && outcome.success) {
      this.actionLog = [];
    }

    const number = this.actionLog.length + 1;
    this.actionLog.push({
      number,
      time: new Date().toISOString(),
      tab: tabId,
      action: type,
      ...(pageName ? { pageName } : {}),
      status: outcome.success ? "Success" : "Failed",
      message: outcome.message,
    });

    const state = this.getState();
    const checks = runChecks(before, state, {
      type,
      tabId,
      success: outcome.success,
    });
    return {
      success: outcome.success,
      message: outcome.message,
      state,
      checks,
    };
  }
}

module.exports = { Browser };
