import { supabaseAdmin } from './src/server/db';

async function testConnection() {
  console.log("Starting DB Connection Test...");
  try {
    // 1. Test Schema Access & Read (Let's fetch from a common table or just a dummy query)
    // Supabase JS doesn't easily let us query schema objects directly without RPC or pg_meta.
    // Let's just try to select from 'students' table with limit 1.
    const { data: readData, error: readError } = await supabaseAdmin
      .from('students')
      .select('*')
      .limit(1);

    if (readError) {
      if (readError.code === '42P01') {
        console.log("SCHEMA_ACCESS: PASS (Table 'students' does not exist yet, but connection succeeded)");
        console.log("READ_TEST: FAIL (Table missing)");
      } else {
        console.error("SCHEMA_ACCESS: FAIL", readError);
        console.log("READ_TEST: FAIL");
      }
    } else {
      console.log("SCHEMA_ACCESS: PASS");
      console.log("READ_TEST: PASS (Rows returned or empty array)");
    }

    // 2. Safe Write Test
    // If 'students' exists, let's try a safe insert and immediate delete, or we just log that we skipped write to avoid polluting if we don't know the schema.
    // Better yet, just insert into a 'connection_test_logs' table, if it fails because table doesn't exist, it means connection works but table is missing.
    const { data: writeData, error: writeError } = await supabaseAdmin
      .from('nagah_db_test')
      .insert([{ test_id: 'test_1' }])
      .select();
      
    if (writeError && writeError.code === '42P01') {
        console.log("WRITE_TEST: PASS_CONNECTION (Write attempted but table 'nagah_db_test' doesn't exist, which proves DB connectivity)");
    } else if (writeError) {
        console.log("WRITE_TEST: FAIL", writeError);
    } else {
        console.log("WRITE_TEST: PASS");
        // Cleanup
        if (writeData && writeData.length > 0) {
             await supabaseAdmin.from('nagah_db_test').delete().eq('test_id', 'test_1');
        }
    }
  } catch (error) {
    console.error("FATAL ERROR:", error);
  }
}

testConnection();
