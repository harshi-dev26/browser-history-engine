const path = require("node:path");
const express = require("express");
const { Browser } = require("./src/browser");
const { runChecks } = require("./src/checker");
const { createRoutes } = require("./src/routes");

const app = express();
const browser = new Browser();
const port = Number(process.env.PORT) || 3000;

app.use(express.json());
app.use(
  "/vendor/bootstrap",
  express.static(path.join(__dirname, "node_modules/bootstrap/dist")),
);
app.use(express.static(path.join(__dirname, "public")));
app.use("/api", createRoutes(browser));

app.use("/api", (req, res) => {
  const result = browser.rejectAttempt(
    `Unknown API path: ${req.method} ${req.originalUrl}`,
    "Unknown API path",
  );
  res.status(400).json(result);
});

app.use((error, req, res, next) => {
  if (error instanceof SyntaxError && error.status === 400 && "body" in error) {
    const result = browser.rejectAttempt(
      "Invalid JSON request body.",
      "Invalid JSON",
    );
    return res.status(400).json(result);
  }

  return next(error);
});

app.use((error, req, res, next) => {
  const result = {
    success: false,
    message: "The server could not process the request.",
    state: browser.getState(),
    checks: runChecks(browser.getState(), browser.getState(), {
      type: "Server error",
      success: false,
    }),
  };
  return res.status(500).json(result);
});

if (require.main === module) {
  app.listen(port, () => {
    console.log(`Browser History Engine is running at http://localhost:${port}`);
  });
}

module.exports = app;
module.exports.app = app;
module.exports.browser = browser;
