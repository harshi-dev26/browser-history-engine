function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}

function sameValue(first, second) {
  return JSON.stringify(first) === JSON.stringify(second);
}

function historyPages(tab) {
  const pages = [...tab.backStack];
  if (tab.currentPage !== null) {
    pages.push(tab.currentPage);
  }
  return pages.concat([...tab.forwardStack].reverse());
}

function check(name, applies, passed, detail) {
  return {
    name,
    status: applies ? (passed ? "Pass" : "Fail") : "Not needed",
    detail: applies ? detail : "This check does not apply to this action.",
  };
}

function summarize(checks) {
  const applied = checks.filter((item) => item.status !== "Not needed");
  return {
    passed: applied.filter((item) => item.status === "Pass").length,
    failed: applied.filter((item) => item.status === "Fail").length,
    notNeeded: checks.length - applied.length,
    total: applied.length,
  };
}

function runChecks(before, after, action) {
  const checks = [];
  const tabs = Array.isArray(after.tabs) ? after.tabs : [];
  const activeExists = tabs.some((tab) => tab.id === after.activeTabId);
  const tabIds = tabs.map((tab) => tab.id);
  const hasUniqueIds = new Set(tabIds).size === tabIds.length;
  const hasNoBlankPages = tabs.every((tab) => {
    const history = [
      ...tab.backStack,
      tab.currentPage,
      ...tab.forwardStack,
    ];
    return history.every(
      (page) => page === null || (typeof page === "string" && page.trim() !== ""),
    );
  });
  const emptyTabsHaveNoHistory = tabs.every(
    (tab) =>
      tab.currentPage !== null ||
      (tab.backStack.length === 0 && tab.forwardStack.length === 0),
  );

  checks.push(
    check("At least one tab is open", true, tabs.length >= 1, "The browser has at least one tab."),
    check("The active tab exists", true, activeExists, "The active tab id points to an open tab."),
    check("Tab ids are unique", true, hasUniqueIds, "Each open tab has a different id."),
    check("History has no blank entries", true, hasNoBlankPages, "Saved page names are not blank."),
    check(
      "Empty tabs have empty history",
      true,
      emptyTabsHaveNoHistory,
      "Tabs without a current page have no back or forward history.",
    ),
  );

  const successfulVisit = action.type === "Visit" && action.success;
  const visitTab = tabs.find((tab) => tab.id === action.tabId);
  checks.push(
    check(
      "Successful visit clears forward history",
      successfulVisit,
      Boolean(visitTab && visitTab.forwardStack.length === 0),
      "The visited tab has an empty forward stack.",
    ),
  );

  const isNavigation =
    action.success && (action.type === "Back" || action.type === "Forward");
  const beforeTab = before.tabs.find((tab) => tab.id === action.tabId);
  const afterTab = tabs.find((tab) => tab.id === action.tabId);
  let movedOneStep = false;
  let orderedPagesUnchanged = false;

  if (isNavigation && beforeTab && afterTab) {
    const oldPages = historyPages(beforeTab);
    const newPages = historyPages(afterTab);
    const oldIndex = beforeTab.backStack.length;
    const newIndex = afterTab.backStack.length;
    const expectedDirection = action.type === "Back" ? -1 : 1;
    movedOneStep =
      oldPages.length === newPages.length &&
      newIndex === oldIndex + expectedDirection;
    orderedPagesUnchanged = sameValue(oldPages, newPages);
  }

  checks.push(
    check(
      "Back or Forward moves one step and keeps page order",
      isNavigation,
      movedOneStep && orderedPagesUnchanged,
      "The current page moved exactly one place in the same ordered history.",
    ),
  );

  const compareOtherTabs = action.type !== "Reset";
  const otherTabsUnchanged = compareOtherTabs
    ? before.tabs
        .filter((tab) => tab.id !== action.tabId)
        .every((tab) => {
          const matchingTab = tabs.find((item) => item.id === tab.id);
          return Boolean(matchingTab && sameValue(tab, matchingTab));
        })
    : false;
  checks.push(
    check(
      "Tabs not acted on are unchanged",
      compareOtherTabs,
      otherTabsUnchanged,
      "All tabs outside the action target kept their history.",
    ),
  );

  const failedAction = action.success === false;
  const failedActionIsUnchanged = failedAction
    ? sameValue(
        {
          tabs: before.tabs,
          activeTabId: before.activeTabId,
          nextTabId: before.nextTabId,
        },
        {
          tabs: after.tabs,
          activeTabId: after.activeTabId,
          nextTabId: after.nextTabId,
        },
      )
    : false;
  checks.push(
    check(
      "Failed action changes no navigation state",
      failedAction,
      failedActionIsUnchanged,
      "A rejected action did not change tabs, page history, or tab ids.",
    ),
  );

  return { items: checks, summary: summarize(checks) };
}

module.exports = { cloneState, historyPages, runChecks };
