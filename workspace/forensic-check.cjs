const pg = require('pg');
const fs = require('fs');
const AdmZip = require('adm-zip');
const path = require('path');

async function runForensic() {
    const dbUrl = process.env.DATABASE_URL;
    if (!dbUrl) {
        console.error("No DATABASE_URL");
        return;
    }

    const client = new pg.Client({ connectionString: dbUrl });
    await client.connect();

    console.log("=== 1. DATABASE ENTITY COUNTS ===");
    const tables = [
        { name: 'students', table: 'public.students' },
        { name: 'trainers', table: 'public.trainers' },
        { name: 'branches', table: 'public.branches' },
        { name: 'courses', table: 'public.courses' },
        { name: 'groups', table: 'public.student_groups' },
        { name: 'educational_programs', table: 'public.educational_programs' },
        { name: 'users', table: 'public.users' },
        { name: 'schedules', table: 'public.class_sessions' },
        { name: 'attendance', table: 'public.session_attendance_records' },
        { name: 'payments', table: 'public.payment_receipts' },
        { name: 'point_transactions', table: 'public.student_points_transactions' },
        { name: 'certificates', table: 'public.issued_certificates' },
        { name: 'audit_logs', table: 'public.audit_logs' }
    ];

    const counts = {};
    for (const t of tables) {
        try {
            const res = await client.query(`SELECT count(*) as cnt FROM ${t.table};`);
            counts[t.name] = parseInt(res.rows[0].cnt, 10);
        } catch (e) {
            counts[t.name] = 'ERROR: ' + e.message;
        }
    }
    console.log(JSON.stringify(counts, null, 2));

    console.log("\n=== 2. ALL STUDENTS IN POSTGRESQL ===");
    const studentsRes = await client.query(`
        SELECT 
            s.id, 
            s.student_code as "studentCode", 
            u.full_name_arabic as name, 
            u.phone, 
            b.name as branch,
            c.title_arabic as course,
            g.name as "group",
            s.created_at as "createdAt",
            s.updated_at as "updatedAt",
            s.legacy_id as "legacyId"
        FROM public.students s
        LEFT JOIN public.users u ON s.id = u.id
        LEFT JOIN public.branches b ON s.branch_id = b.id
        LEFT JOIN public.courses c ON s.course_id = c.id
        LEFT JOIN public.student_groups g ON s.group_id = g.id
        ORDER BY s.student_code ASC;
    `);
    console.log(`Total Students Retrieved: ${studentsRes.rows.length}`);
    
    // Output summary of student codes
    const codes = studentsRes.rows.map(s => s.studentCode);
    console.log("First 10 codes:", codes.slice(0, 10));
    console.log("Last 10 codes:", codes.slice(-10));

    // Check legacy package inside /data/migration/latest_package.zip
    console.log("\n=== 3. LEGACY PACKAGE INSPECTION ===");
    const zipPath = '/data/migration/latest_package.zip';
    if (fs.existsSync(zipPath)) {
        const zip = new AdmZip(zipPath);
        const entries = zip.getEntries();
        console.log("Zip entries:", entries.map(e => e.entryName));
        
        for (const entry of entries) {
            if (entry.entryName.endsWith('.json')) {
                try {
                    const content = JSON.parse(entry.getData().toString('utf-8'));
                    if (Array.isArray(content)) {
                        console.log(`- ${entry.entryName}: ${content.length} records`);
                    } else if (content.data && Array.isArray(content.data)) {
                        console.log(`- ${entry.entryName} (data): ${content.data.length} records`);
                    } else {
                        console.log(`- ${entry.entryName}: Object keys ${Object.keys(content)}`);
                    }
                } catch (e) {
                    console.log(`- ${entry.entryName}: Parse error`);
                }
            }
        }
    } else {
        console.log("latest_package.zip not found at /data/migration/latest_package.zip");
    }

    await client.end();
}

run().catch(console.error);
