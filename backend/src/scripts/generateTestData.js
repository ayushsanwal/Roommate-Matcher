require("dotenv").config();

const pool = require("../db");

const NUM_USERS = 50;
const MAX_PREF = 5;
const MAX_BLACKLIST = 5;


function getRandomSample(array, count, exclude) {

    const filtered = array.filter(x => x !== exclude);

    const shuffled =
        filtered.sort(() => Math.random() - 0.5);

    return shuffled.slice(0, count);
}


async function clearDatabase() {

    console.log("Clearing database...");

    await pool.query("DELETE FROM matches");
    await pool.query("DELETE FROM matching_runs");
    await pool.query("DELETE FROM preferences");
    await pool.query("DELETE FROM blacklists");
    await pool.query("DELETE FROM users");

    console.log("Database cleared.");
}


async function createUsers() {

    console.log("Creating users...");

    const userIds = [];

    for (let i = 1; i <= NUM_USERS; i++) {

        const result = await pool.query(

            `INSERT INTO users
             (name, email, password_hash, status)
             VALUES ($1,$2,'testhash','ACTIVE')
             RETURNING id`,

            [`User${i}`, `user${i}@test.com`]

        );

        userIds.push(result.rows[0].id);
    }

    console.log(userIds.length + " users created.");

    return userIds;
}


async function createPreferences(userIds) {

    console.log("Creating preferences...");

    let count = 0;

    for (const userId of userIds) {

        const prefCount =
            Math.floor(Math.random() * MAX_PREF);

        const prefs =
            getRandomSample(userIds, prefCount, userId);

        for (let i = 0; i < prefs.length; i++) {

            await pool.query(

                `INSERT INTO preferences
                 (user_id, preferred_user_id, rank)
                 VALUES ($1,$2,$3)`,

                [userId, prefs[i], i + 1]

            );

            count++;
        }
    }

    console.log(count + " preferences created.");
}


async function createBlacklists(userIds) {

    console.log("Creating blacklists...");

    let count = 0;

    for (const userId of userIds) {

        const blacklistCount =
            Math.floor(Math.random() * MAX_BLACKLIST);

        const blacklisted =
            getRandomSample(userIds, blacklistCount, userId);

        for (const blocked of blacklisted) {

            await pool.query(

                `INSERT INTO blacklists
                 (user_id, blacklisted_user_id)
                 VALUES ($1,$2)`,

                [userId, blocked]

            );

            count++;
        }
    }

    console.log(count + " blacklist entries created.");
}


async function main() {

    try {

        console.log("Starting test data generation...");

        await clearDatabase();

        const userIds =
            await createUsers();

        await createPreferences(userIds);

        await createBlacklists(userIds);

        console.log("Test data generation complete.");

    }
    catch (err) {

        console.error("ERROR:", err);

    }
    finally {

        await pool.end();

        process.exit(0);

    }
}


// THIS LINE IS CRITICAL
main();