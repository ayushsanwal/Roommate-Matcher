const pool = require("./db");

async function initDatabase() {
    try {

        await pool.query(`
            CREATE TABLE IF NOT EXISTS users (
                id SERIAL PRIMARY KEY,
                name VARCHAR(100) NOT NULL,
                email VARCHAR(255) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,
                subscription_type VARCHAR(20) DEFAULT 'FREE',
                status VARCHAR(20) DEFAULT 'ACTIVE',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS preferences (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                preferred_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                rank INTEGER NOT NULL,
                UNIQUE(user_id, preferred_user_id)
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS blacklists (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                blacklisted_user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                UNIQUE(user_id, blacklisted_user_id)
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS matching_runs (
                id SERIAL PRIMARY KEY,
                run_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS matches (
                id SERIAL PRIMARY KEY,
                run_id INTEGER REFERENCES matching_runs(id),
                user1_id INTEGER REFERENCES users(id),
                user2_id INTEGER REFERENCES users(id)
            );
        `);

        await pool.query(`
            CREATE TABLE IF NOT EXISTS subscriptions (
                id SERIAL PRIMARY KEY,
                user_id INTEGER REFERENCES users(id),
                plan_type VARCHAR(20) NOT NULL,
                start_date TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                end_date TIMESTAMP
            );
        `);

        console.log("All tables created successfully");

    } catch (err) {
        console.error("Error creating tables:", err);
    } finally {
        process.exit();
    }
}

initDatabase();