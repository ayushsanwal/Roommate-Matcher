const PDFDocument = require("pdfkit");
const fs = require("fs");
const path = require("path");
const pool = require("../db");

async function generateMatchingPDF(runId) {

    // Fetch matches with user names
    const result = await pool.query(`
        SELECT
            u1.name AS user1_name,
            u2.name AS user2_name
        FROM matches m
        JOIN users u1 ON m.user1_id = u1.id
        JOIN users u2 ON m.user2_id = u2.id
        WHERE m.run_id = $1
    `, [runId]);

    const matches = result.rows;

    // Ensure exports directory exists
    const exportDir = path.join(__dirname, "../../exports");

    if (!fs.existsSync(exportDir)) {
        fs.mkdirSync(exportDir);
    }

    const filePath =
        path.join(exportDir, `matching_run_${runId}.pdf`);

    const doc = new PDFDocument();

    const stream =
        fs.createWriteStream(filePath);

    doc.pipe(stream);

    // Title
    doc.fontSize(20)
       .text("Roommate Matching Results", {
           align: "center"
       });

    doc.moveDown();

    doc.fontSize(12)
       .text(`Run ID: ${runId}`);

    doc.moveDown();

    // Table
    matches.forEach((match, index) => {

        doc.text(
            `${index + 1}. ${match.user1_name} ↔ ${match.user2_name}`
        );

    });

    doc.end();

    return new Promise((resolve) => {

        stream.on("finish", () => {
            resolve(filePath);
        });

    });
}

module.exports = {
    generateMatchingPDF
};