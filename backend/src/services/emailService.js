const nodemailer = require("nodemailer");
const pool = require("../db");
const { generateMatchingPDF } =
    require("./pdfService");


// Configure transporter
const transporter =
    nodemailer.createTransport({

        service: "gmail",

        auth: {

            user: process.env.EMAIL_USER,
            pass: process.env.EMAIL_PASS

        }

    });


async function sendMatchingEmails(runId) {

    // Generate PDF
    const pdfPath =
        await generateMatchingPDF(runId);

    // Get user emails and matches
    const result = await pool.query(`

        SELECT
            u1.email AS email1,
            u1.name AS name1,
            u2.email AS email2,
            u2.name AS name2
        FROM matches m
        JOIN users u1 ON m.user1_id = u1.id
        JOIN users u2 ON m.user2_id = u2.id
        WHERE m.run_id = $1

    `, [runId]);


    for (const row of result.rows) {

        // Email to user1
        await transporter.sendMail({

            from: process.env.EMAIL_USER,

            to: row.email1,

            subject: "Your Roommate Assignment",

            text:
                `Hello ${row.name1},

Your roommate is ${row.name2}.

Please find attached the assignment PDF.`,

            attachments: [

                {
                    filename: "roommate_assignment.pdf",
                    path: pdfPath
                }

            ]

        });


        // Email to user2
        await transporter.sendMail({

            from: process.env.EMAIL_USER,

            to: row.email2,

            subject: "Your Roommate Assignment",

            text:
                `Hello ${row.name2},

Your roommate is ${row.name1}.

Please find attached the assignment PDF.`,

            attachments: [

                {
                    filename: "roommate_assignment.pdf",
                    path: pdfPath
                }

            ]

        });

    }

}

module.exports = {
    sendMatchingEmails
};