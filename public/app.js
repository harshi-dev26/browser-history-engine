import { pageFor } from "./pages.js";

const byId = (id) => document.getElementById(id);
const pageInput = byId("page");
const message = byId("message");
let busy = false;

function element(tag, text, className = "") {
  const node = document.createElement(tag);
  node.textContent = text;
  node.className = className;
  return node;
}

function renderTabs(tabs, activeId) {
  const buttons = tabs.map((tab) => {
    const label = pageFor(tab.currentPage).title;
    const button = element("button", label);
    button.title = `Tab ${tab.id}: ${label}`;
    button.setAttribute("aria-label", button.title);
    button.dataset.path = "tabs/switch";
    button.dataset.tabId = tab.id;
    button.setAttribute("aria-pressed", String(tab.id === activeId));
    return button;
  });
  byId("tabs").replaceChildren(...buttons);
}

function renderStack(id, stack) {
  // The last array item is the next page that Back or Forward will open.
  const rows = [...stack].reverse().map((page, index) => {
    const row = element("li", page);
    if (index === 0) row.append(element("span", "Top", "top"));
    return row;
  });
  if (rows.length === 0) rows.push(element("li", "Empty", "muted"));
  byId(id).replaceChildren(...rows);
}

function renderLog(entries) {
  byId("empty-log").hidden = entries.length > 0;
  byId("log-area").hidden = entries.length === 0;
  const rows = document.createDocumentFragment();
  for (const entry of [...entries].reverse()) {
    const row = document.createElement("tr");
    const time = element("td", new Date(entry.time).toLocaleTimeString());
    time.title = entry.time;
    row.append(
      element("td", entry.number),
      time,
      element("td", entry.tab ?? "—"),
      element("td", entry.action),
      element("td", entry.pageName ?? "—"),
      element("td", entry.status, entry.status === "Failed" ? "fail" : "pass"),
      element("td", entry.message),
    );
    rows.append(row);
  }
  byId("log").replaceChildren(rows);
}

function renderChecks(checks) {
  const colors = { Pass: "pass", Fail: "fail", "Not needed": "muted" };
  const rows = checks.items.map((item) => {
    const row = element("li", item.name);
    row.append(element("strong", item.status, colors[item.status]));
    return row;
  });
  byId("checks").replaceChildren(...rows);
  const { passed, total, failed } = checks.summary;
  const summary = byId("summary");
  summary.textContent = `${passed} of ${total} checks passed`;
  summary.className = failed > 0 ? "fail" : "pass";
}

function pageCard(address) {
  const page = pageFor(address);
  const card = element("div", "", "site-card");
  card.dataset.theme = page.theme;
  const visit = element("button", "", "card-link");
  visit.dataset.address = address;
  const art = element("span", "", "card-art");
  art.setAttribute("aria-hidden", "true");
  const title = element("strong", page.title);
  visit.append(art, title, element("small", page.description));
  visit.setAttribute("aria-label", page.title);
  const newTab = element("button", "Open in new tab", "new-tab-link");
  newTab.title = "Open " + page.title + " in a new tab";
  newTab.dataset.newTab = address;
  card.append(visit, newTab);
  return card;
}

function renderPage(address) {
  const page = pageFor(address);
  const view = byId("page-view");
  view.dataset.theme = page.theme;
  const header = element("header", "", "site-header");
  header.append(
    element("p", page.section, "section-name"),
    element("h2", page.title),
  );
  if (page.description)
    header.append(element("p", page.description, "page-description"));
  view.replaceChildren(header);
  for (const text of page.paragraphs)
    view.append(element("p", text, "reading"));
  if (page.links.length) {
    const cards = element("div", "", "site-links");
    cards.append(...page.links.map(pageCard));
    view.append(cards);
  }
}

function render(result) {
  const { state, checks } = result;
  const active = state.tabs.find((tab) => tab.id === state.activeTabId);
  renderTabs(state.tabs, state.activeTabId);
  const address = active?.currentPage ?? null;
  pageInput.value = address ?? "";
  renderPage(address);
  for (const [path, stack] of [
    ["back", active?.backStack],
    ["forward", active?.forwardStack],
  ]) {
    document
      .querySelector(`[data-path="${path}"]`)
      .classList.toggle("dim", !stack?.length);
  }
  byId("current-page").textContent = active?.currentPage ?? "No page open";
  renderStack("back-stack", active?.backStack ?? []);
  renderStack("forward-stack", active?.forwardStack ?? []);
  renderLog(state.actionLog);
  renderChecks(checks);
  message.textContent = result.message;
  message.classList.toggle("error", !result.success);
}

function setBusy(value) {
  busy = value;
  for (const control of document.querySelectorAll("button, input")) {
    control.disabled = value;
  }
}

async function send(path, body) {
  const options = { method: path === "state" ? "GET" : "POST" };
  if (body !== undefined) {
    options.headers = { "Content-Type": "application/json" };
    options.body = JSON.stringify(body);
  }
  const response = await fetch(`/api/${path}`, options);
  const result = await response.json();
  render(result);
  return result.success;
}

async function request(path, body, nextAddress) {
  if (busy) return;
  const focused = document.activeElement;
  setBusy(true);
  try {
    const success = await send(path, body);
    // Keep the lock until both actions finish; the first response selects the new tab.
    if (success && nextAddress !== undefined) {
      setBusy(true);
      await send("visit", { page: nextAddress });
    }
  } catch (error) {
    message.textContent =
      error instanceof TypeError
        ? "Cannot reach the server. Start it with npm start, then reload this page."
        : "The server returned an unreadable response. Reload to get the latest state.";
    message.classList.add("error");
    byId("summary").textContent = "Current checks unavailable";
    byId("summary").className = "muted";
  } finally {
    setBusy(false);
    // Rebuilding the tab bar replaces its buttons, so restore keyboard focus.
    if (focused?.dataset.tabId) {
      document
        .querySelector(`[data-tab-id="${focused.dataset.tabId}"]`)
        ?.focus();
    } else if (focused === pageInput || focused?.matches("button")) {
      focused.focus();
    }
  }
}

byId("visit-form").addEventListener("submit", (event) => {
  event.preventDefault();
  request("visit", { page: pageInput.value });
});

document.addEventListener("click", (event) => {
  const button = event.target.closest("button");
  if (!button) return;
  const { path, tabId, address, newTab } = button.dataset;
  if (newTab) return request("tabs", undefined, newTab);
  if (address) return request("visit", { page: address });
  if (!path) return;
  request(path, tabId ? { tabId: Number(tabId) } : undefined);
});

request("state");
