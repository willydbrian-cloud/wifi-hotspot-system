const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Serve layout from the public folder
app.use(express.static("public"));

// API Routing Gateway
const paymentRoutes = require("./routes/payment");
app.use("/api", paymentRoutes);

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🚀 Brian WiFi Server ignited! Server running at http://localhost:${PORT}`);
});