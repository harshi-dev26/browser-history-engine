const express = require("express");
const { runChecks } = require("./checker");

function stateResponse(browser) {
  const state = browser.getState();
  return {
    success: true,
    message: "Current browser state.",
    state,
    checks: runChecks(state, state, { type: "Get state", success: true }),
  };
}

function createRoutes(browser) {
  const router = express.Router();

  router.get("/state", (req, res) => {
    res.status(200).json(stateResponse(browser));
  });
  router.post("/visit", (req, res) => {
    const result = browser.visit(req.body?.page);
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/back", (req, res) => {
    const result = browser.back();
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/forward", (req, res) => {
    const result = browser.forward();
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/tabs", (req, res) => {
    const result = browser.openTab();
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/tabs/switch", (req, res) => {
    const result = browser.switchTab(req.body?.tabId);
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/tabs/next", (req, res) => {
    const result = browser.nextTab();
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/tabs/previous", (req, res) => {
    const result = browser.previousTab();
    res.status(result.success ? 200 : 400).json(result);
  });
  router.post("/reset", (req, res) => {
    const result = browser.reset();
    res.status(200).json(result);
  });

  return router;
}

module.exports = { createRoutes, stateResponse };
