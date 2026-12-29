const pg = require('pg');
const fs = require('fs');
const path = require('path');
const AdmZip = require('adm-zip');

async function runInvestigation() {
    console.log("=== STEP 1: DB IDENTITY & CONNECTION ===");
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
        console.log("DATABASE_URL is not set in process.env");
        return;
    }
    
    // Parse URL safely
    try {
        const u = new URL(dbUrl);
        console.log(`DB Protocol: ${u.protocol}`);
        console.log(`DB Host: ${u.hostname}`);
        console.log(`DB Port: ${u.port || '5432'}`);
        console.log(`DB Database Name: ${u.pathname.replace(/^\//, '')}`);
        console.log(`DB User: ${u.username}`);
        console.log(`DB Password Present: ${Boolean(u.password)}`);
    } catch (e) {
        console.log("Could not parse DATABASE_URL as URL:", e.message);
    }

    const client = new pg.Client({ connectionString: dbUrl });
    await client.connect();
    console.log("PostgreSQL Connected Successfully: PASS");

    // Current Database & Current User & Current Schema
    const sessionRes = await client.query(`
        SELECT 
            current_database() as db_name,
            current_schema() as cur_schema,
            current_user as cur_user,
            version() as pg_version;
    `);
    console.log("Session Info:", sessionRes.rows[0]);

    // Check all schemas
    const schemasRes = await client.query(`SELECT schema_name FROM information_schema.schemata;`);
    console.log("Available Schemas:", schemasRes.rows.map(r => r.schema_name));

    console.log("\n=== STEP 2: SCHEMA & ALL TABLES ROW COUNTS ===");
    const tablesList = [
        'branches',
        'educational_programs',
        'courses',
        'users',
        'students',
        'trainers',
        'student_groups',
        'group_enrollments',
        'class_sessions',
        'session_attendance_records',
        'payment_receipts',
        'student_points_transactions',
        'certificate_templates',
        'issued_certificates',
        'audit_logs'
    ];

    for (const tbl of tablesList) {
        // Check if table exists in information_schema
        const check = await client.query(`
            SELECT table_schema, table_name 
            FROM information_schema.tables 
            WHERE table_schema = 'public' AND table_name = $1;
        `, [tbl]);
        
        if (check.rows.length === 0) {
            console.log(`TABLE: public.${tbl} | EXISTS: NO | ROW COUNT: N/A`);
        } else {
            try {
                const countRes = await client.query(`SELECT count(*) as cnt FROM public.${tbl};`);
                console.log(`TABLE: public.${tbl} | EXISTS: YES | ROW COUNT: ${countRes.rows[0].cnt}`);
            } catch (err) {
                console.log(`TABLE: public.${tbl} | EXISTS: YES | ERROR: ${err.message}`);
            }
        }
    }

    // Also list ALL user tables in public schema
    const allTablesRes = await client.query(`
        SELECT table_name 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE';
    `);
    console.log("All Public Tables in DB:", allTablesRes.rows.map(r => r.table_name));

    console.log("\n=== STEP 3: SEARCHING FOR STUDENT / TRAINEE DATA IN ALL TABLES ===");
    for (const r of allTablesRes.rows) {
        const tbl = r.table_name;
        const cntRes = await client.query(`SELECT count(*) as cnt FROM public."${tbl}";`);
        const count = parseInt(cntRes.rows[0].cnt, 10);
        if (count > 0) {
            console.log(`-> Non-empty table: public."${tbl}" has ${count} rows.`);
            const sample = await client.query(`SELECT * FROM public."${tbl}" LIMIT 5;`);
            console.log(`   Sample columns:`, Object.keys(sample.rows[0]));
        }
    }

    // Check users table specifically
    const usersCount = await client.query(`SELECT count(*) as cnt FROM public.users;`);
    console.log(`public.users row count: ${usersCount.rows[0].cnt}`);

    // Check if any table contains student codes
    const studentCodes = ["A001", "A002", "A003", "A004", "A108", "A124", "E101"];
    console.log("Searching for sample codes in users table (if any):");
    try {
        const matchUsers = await client.query(`
            SELECT id, email, full_name_arabic, role FROM public.users 
            WHERE id::text ILIKE ANY($1) OR email ILIKE ANY($1) OR full_name_arabic ILIKE ANY($1);
        `, [studentCodes.map(c => `%${c}%`)]);
        console.log(`Matches in users: ${matchUsers.rows.length}`);
    } catch(e) {
        console.log("Error searching users:", e.message);
    }

    await client.end();
}

runInvestigation().catch(console.error);
