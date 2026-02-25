const express = require("express");
const router = express.Router();
const pool = require("../db");

// Submit preferences
router.post("/", async (req, res) => {
    try {

        const { user_id, preferences } = req.body;

        if (!user_id || !preferences) {
            return res.status(400).json({
                error: "user_id and preferences required"
            });
        }

        // Get user's subscription type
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

        const maxPreferences = subscription === "PREMIUM" ? 10 : 5;

        if (preferences.length > maxPreferences) {
            return res.status(400).json({
                error: `Maximum ${maxPreferences} preferences allowed`
            });
        }

        // Delete old preferences
        await pool.query(
            "DELETE FROM preferences WHERE user_id = $1",
            [user_id]
        );

        // Insert new preferences
        for (const pref of preferences) {

            await pool.query(
                `INSERT INTO preferences 
                (user_id, preferred_user_id, rank)
                VALUES ($1, $2, $3)`,
                [user_id, pref.preferred_user_id, pref.rank]
            );
        }

        res.json({
            message: "Preferences saved successfully"
        });

    } catch (err) {
        res.status(500).json({
            error: err.message
        });
    }
});

module.exports = router;