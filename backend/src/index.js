const matchingRoutes = require("./routes/matching");
const blacklistRoutes = require("./routes/blacklist");
const preferenceRoutes = require("./routes/preferences");
const userRoutes = require("./routes/users");
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const pool = require("./db");

const app = express();

app.use(cors());
app.use(express.json());

app.use("/api/users", userRoutes);

app.use("/api/preferences", preferenceRoutes);
app.use("/api/blacklist", blacklistRoutes);
app.use("/api/matching", matchingRoutes);

const PORT = process.env.PORT || 5000;

app.get("/", async (req, res) => {
    try {
        const result = await pool.query("SELECT NOW()");
        res.json({
            message: "Database connected successfully",
            time: result.rows[0].now
        });
    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});