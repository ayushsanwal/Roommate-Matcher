const express = require("express");
const router = express.Router();
const pool = require("../db");

// Submit blacklist
router.post("/", async (req, res) => {
    try {

        const { user_id, blacklist } = req.body;

        if (!user_id || !blacklist) {
            return res.status(400).json({
                error: "user_id and blacklist required"
            });
        }

        // Get subscription type
        const userResult = await pool.query(
            "SELECT subscription_type FROM users WHERE id = $1",
            [user_id]
        );

        if (userResult.rows.length === 0) {
            return res.status(404).json({
                error: "User not found"
            });
        }

        const subscription = userResult.rows[0].subscription_type;

        const maxBlacklist = subscription === "PREMIUM" ? 10 : 5;

        if (blacklist.length > maxBlacklist) {
            return res.status(400).json({
                error: `Maximum ${maxBlacklist} blacklist entries allowed`
            });
        }

        // Delete old blacklist
        await pool.query(
            "DELETE FROM blacklists WHERE user_id = $1",
            [user_id]
        );

        // Insert new blacklist entries
        for (const blockedUserId of blacklist) {

            await pool.query(
                `INSERT INTO blacklists 
                (user_id, blacklisted_user_id)
                VALUES ($1, $2)`,
                [user_id, blockedUserId]
            );
        }

        res.json({
            message: "Blacklist saved successfully"
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

module.exports = router;