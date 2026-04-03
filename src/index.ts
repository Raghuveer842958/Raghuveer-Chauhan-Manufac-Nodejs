import express from "express";
import { errorHandler } from "./middleware/errorHandler";
import productRoutes from "./routes/products";

const app = express();
const PORT = process.env.PORT || 3000;

// middleware
app.use(express.json());

// routes
app.use("/products", productRoutes);

// health check
app.get("/health", (req, res) => {
  res.json({ status: "ok" });
});

// error handler — must be last
app.use(errorHandler);

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});

export default app;
