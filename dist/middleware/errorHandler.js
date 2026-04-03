"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.errorHandler = errorHandler;
function errorHandler(err, req, res, next) {
    console.error(err);
    if (err.type === "pricing_unavailable") {
        res.status(502).json({ error: "pricing_unavailable" });
        return;
    }
    res.status(500).json({ error: "internal_server_error" });
}
