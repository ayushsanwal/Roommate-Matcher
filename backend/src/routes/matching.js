const express = require("express");
const router = express.Router();
const pool = require("../db");
const { runMatching } = require("../services/matchingService");
const { sendMatchingEmails } =
    require("../services/emailService");

router.post("/run", async (req, res) => {

    try {

        const matches = await runMatching();

        // Create matching run record
        const runResult = await pool.query(
            "INSERT INTO matching_runs DEFAULT VALUES RETURNING id"
        );

        const runId = runResult.rows[0].id;

        // Save matches
        for (const match of matches) {

            await pool.query(
                `INSERT INTO matches (run_id, user1_id, user2_id)
                 VALUES ($1, $2, $3)`,
                [runId, match.u, match.v]
            );
        }

        await sendMatchingEmails(runId);

            res.json({
                message: "Matching completed and emails sent",
                matches
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });
    }
});

router.get("/results", async (req, res) => {

    try {

        // Step 1: Get latest run id
        const runResult = await pool.query(`
            SELECT id
            FROM matching_runs
            ORDER BY run_date DESC
            LIMIT 1
        `);

        if (runResult.rows.length === 0) {

            return res.json({
                matches: []
            });

        }

        const runId = runResult.rows[0].id;

        // Step 2: Get matches ONLY from latest run
        const result = await pool.query(`
            SELECT 
                m.run_id,
                m.user1_id,
                u1.name as user1_name,
                m.user2_id,
                u2.name as user2_name,
                mr.run_date
            FROM matches m
            JOIN users u1 ON m.user1_id = u1.id
            JOIN users u2 ON m.user2_id = u2.id
            JOIN matching_runs mr ON m.run_id = mr.id
            WHERE m.run_id = $1
        `, [runId]);

        res.json({
            run_id: runId,
            matches: result.rows
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });

    }

});

router.get("/latest", async (req, res) => {

    try {

        const runResult = await pool.query(`
            SELECT id 
            FROM matching_runs
            ORDER BY run_date DESC
            LIMIT 1
        `);

        if (runResult.rows.length === 0) {
            return res.json({
                message: "No matching runs found"
            });
        }

        const runId = runResult.rows[0].id;

        const matchesResult = await pool.query(`
            SELECT 
                m.user1_id,
                u1.name as user1_name,
                m.user2_id,
                u2.name as user2_name
            FROM matches m
            JOIN users u1 ON m.user1_id = u1.id
            JOIN users u2 ON m.user2_id = u2.id
            WHERE m.run_id = $1
        `, [runId]);

        res.json({
            run_id: runId,
            matches: matchesResult.rows
        });

    } catch (err) {

        res.status(500).json({
            error: err.message
        });
    }
});

const { generateMatchingPDF } =
    require("../services/pdfService");


router.get("/export-pdf", async (req, res) => {

    try {

        const runResult = await pool.query(`
            SELECT id
            FROM matching_runs
            ORDER BY run_date DESC
            LIMIT 1
        `);

        if (runResult.rows.length === 0) {

            return res.status(404)
                .json({ error: "No runs found" });

        }

        const runId = runResult.rows[0].id;

        const filePath =
            await generateMatchingPDF(runId);

        res.download(filePath);

    }
    catch (err) {

        res.status(500)
            .json({ error: err.message });

    }

});



module.exports = router;