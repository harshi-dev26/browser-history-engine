const assert = require("node:assert/strict");
const test = require("node:test");
const { Browser } = require("../src/browser");
const { runChecks } = require("../src/checker");

let expressAvailable = true;
try {
  require.resolve("express");
} catch {
  expressAvailable = false;
}

test("visit, back, forward, and visiting after back replace forward history", () => {
  const browser = new Browser();
  browser.visit("A");
  browser.visit("B");
  browser.visit("C");

  assert.equal(browser.back().state.tabs[0].currentPage, "B");
  assert.equal(browser.back().state.tabs[0].currentPage, "A");
  const visit = browser.visit("D");
  assert.deepEqual(visit.state.tabs[0].backStack, ["A"]);
  assert.deepEqual(visit.state.tabs[0].forwardStack, []);
  assert.equal(browser.forward().success, false);
});

test("validates page input, trims it, limits length, and rejects current duplicate", () => {
  const browser = new Browser();
  for (const value of [undefined, null, 42, "", "   "]) {
    assert.equal(browser.visit(value).success, false);
  }
  assert.equal(browser.visit("x".repeat(201)).success, false);
  assert.equal(browser.visit("  google.com  ").state.tabs[0].currentPage, "google.com");
  assert.equal(browser.visit("google.com").success, false);
});

test("rejects Back and Forward when the matching history is empty", () => {
  const browser = new Browser();
  assert.equal(browser.back().success, false);
  assert.equal(browser.forward().success, false);
});

test("opens, switches, cycles, wraps, and rejects cycles with one tab", () => {
  const browser = new Browser();
  assert.equal(browser.nextTab().success, false);
  assert.equal(browser.previousTab().success, false);
  browser.openTab();
  assert.equal(browser.previousTab().state.activeTabId, 1);
  assert.equal(browser.nextTab().state.activeTabId, 2);
  assert.equal(browser.switchTab(1).state.activeTabId, 1);
  assert.equal(browser.switchTab(1).state.activeTabId, 1);
  assert.equal(browser.switchTab(99).success, false);
});

test("rejects an eleventh tab and does not reuse ids after reset", () => {
  const browser = new Browser();
  for (let index = 1; index < 10; index += 1) {
    assert.equal(browser.openTab().success, true);
  }
  assert.equal(browser.openTab().success, false);
  const oldIds = browser.getState().tabs.map((tab) => tab.id);
  const reset = browser.reset();
  assert.equal(reset.state.tabs.length, 1);
  assert.equal(reset.state.tabs[0].id, 11);
  assert.equal(reset.state.actionLog.length, 1);
  assert.equal(oldIds.includes(reset.state.tabs[0].id), false);
});

test("records successful and rejected attempts in the action log", () => {
  const browser = new Browser();
  browser.back();
  const result = browser.visit("example.com");
  assert.deepEqual(
    result.state.actionLog.map((entry) => [entry.number, entry.status]),
    [
      [1, "Failed"],
      [2, "Success"],
    ],
  );
  assert.ok(result.state.actionLog[1].time);
  assert.equal(result.state.actionLog[1].pageName, "example.com");
});

test("checks the requested two-tab demo flow", () => {
  const browser = new Browser();
  browser.visit("A");
  browser.visit("B");
  browser.visit("C");
  browser.back();
  browser.back();
  assert.equal(browser.getState().tabs[0].currentPage, "A");
  browser.visit("D");
  assert.deepEqual(browser.getState().tabs[0].backStack, ["A"]);
  assert.deepEqual(browser.getState().tabs[0].forwardStack, []);
  assert.equal(browser.forward().success, false);
  browser.openTab();
  browser.visit("E");
  browser.previousTab();
  assert.equal(browser.getState().activeTabId, 1);
  assert.equal(browser.getState().tabs[0].currentPage, "D");
});

test("checker marks a deliberately broken state as failed", () => {
  const broken = {
    tabs: [],
    activeTabId: 1,
    nextTabId: 2,
    actionLog: [],
  };
  const result = runChecks(broken, broken, { type: "Get state", success: true });
  assert.equal(result.items[0].status, "Fail");
  assert.ok(result.summary.failed >= 1);
});

test("every rejected action leaves navigation state unchanged", () => {
  const browser = new Browser();
  browser.visit("home");
  const before = browser.getState();
  const result = browser.visit("home");
  assert.equal(result.checks.items.at(-1).status, "Pass");
  assert.deepEqual(
    {
      tabs: result.state.tabs,
      activeTabId: result.state.activeTabId,
      nextTabId: result.state.nextTabId,
    },
    {
      tabs: before.tabs,
      activeTabId: before.activeTabId,
      nextTabId: before.nextTabId,
    },
  );
});

test(
  "API returns its standard shape, serves local Bootstrap, and handles bad routes and JSON",
  { skip: !expressAvailable },
  async () => {
    const { app } = require("../server");
    const server = app.listen(0);
    await new Promise((resolve) => server.once("listening", resolve));
    const address = server.address();
    const baseUrl = `http://127.0.0.1:${address.port}`;

    try {
      const stateResponse = await fetch(`${baseUrl}/api/state`);
      const stateBody = await stateResponse.json();
      assert.equal(stateResponse.status, 200);
      assert.equal(stateBody.success, true);
      assert.ok(stateBody.state.tabs.length >= 1);
      assert.ok(Array.isArray(stateBody.checks.items));

      const bootstrapResponse = await fetch(
        `${baseUrl}/vendor/bootstrap/css/bootstrap.min.css`,
      );
      assert.equal(bootstrapResponse.status, 200);

      const invalidJsonResponse = await fetch(`${baseUrl}/api/visit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad json",
      });
      const invalidJsonBody = await invalidJsonResponse.json();
      assert.equal(invalidJsonResponse.status, 400);
      assert.equal(invalidJsonBody.success, false);
      assert.ok(invalidJsonBody.state);
      assert.ok(invalidJsonBody.checks);

      const unknownPathResponse = await fetch(`${baseUrl}/api/no-such-route`);
      const unknownPathBody = await unknownPathResponse.json();
      assert.equal(unknownPathResponse.status, 400);
      assert.equal(unknownPathBody.success, false);
      assert.ok(unknownPathBody.state);
      assert.ok(unknownPathBody.checks);
    } finally {
      await new Promise((resolve, reject) =>
        server.close((error) => (error ? reject(error) : resolve())),
      );
    }
  },
);
