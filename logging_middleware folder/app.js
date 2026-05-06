const Log = require("./logger");

// Example logs
Log("backend", "info", "handler", "Application started");

Log("backend", "error", "handler", "received string, expected bool");

Log("backend", "fatal", "db", "Critical database connection failure.");