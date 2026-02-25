const pool = require("../db");
const blossom = require("edmonds-blossom");


async function runMatching() {

    // Step 1: Get all active users
    const usersResult = await pool.query(
        "SELECT id FROM users WHERE status = 'ACTIVE'"
    );

    const users = usersResult.rows.map(u => u.id);

    // Map user id → index (Blossom uses indices)
    const userIndex = new Map();
    const indexUser = new Map();

    users.forEach((id, i) => {
        userIndex.set(id, i);
        indexUser.set(i, id);
    });


    // Step 2: Get preferences
    const prefResult = await pool.query(
        "SELECT user_id, preferred_user_id, rank FROM preferences"
    );


    // Step 3: Get blacklist
    const blacklistResult = await pool.query(
        "SELECT user_id, blacklisted_user_id FROM blacklists"
    );

    const blacklistSet = new Set();

    blacklistResult.rows.forEach(row => {

        blacklistSet.add(`${row.user_id}-${row.blacklisted_user_id}`);
        blacklistSet.add(`${row.blacklisted_user_id}-${row.user_id}`);

    });


    // Step 4: Build weight map
    const weightMap = new Map();

    prefResult.rows.forEach(row => {

        const key = `${row.user_id}-${row.preferred_user_id}`;

        const weight = 100 - row.rank;

        weightMap.set(key, weight);

    });


    // Step 5: Build Blossom edge list
    const edges = [];

    for (let i = 0; i < users.length; i++) {

        for (let j = i + 1; j < users.length; j++) {

            const u = users[i];
            const v = users[j];

            if (blacklistSet.has(`${u}-${v}`)) continue;

            const w1 = weightMap.get(`${u}-${v}`) || 0;
            const w2 = weightMap.get(`${v}-${u}`) || 0;

            const weight = w1 + w2;

            if (weight > 0) {

                edges.push([
                    userIndex.get(u),
                    userIndex.get(v),
                    weight
                ]);

            }
        }
    }


    // Step 6: Run Blossom algorithm
    const result = blossom(edges);


    // Step 7: Convert result to match list
    const matches = [];

    for (let i = 0; i < result.length; i++) {

        const partner = result[i];

        if (partner !== -1 && i < partner) {

            matches.push({
                u: indexUser.get(i),
                v: indexUser.get(partner)
            });

        }
    }

    return matches;

}


module.exports = {
    runMatching
};