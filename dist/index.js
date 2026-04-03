"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const errorHandler_1 = require("./middleware/errorHandler");
const products_1 = __importDefault(require("./routes/products"));
const app = (0, express_1.default)();
const PORT = process.env.PORT || 3000;
// middleware
app.use(express_1.default.json());
// routes
app.use("/products", products_1.default);
// health check
app.get("/health", (req, res) => {
    res.json({ status: "ok" });
});
// error handler — must be last
app.use(errorHandler_1.errorHandler);
app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
exports.default = app;
