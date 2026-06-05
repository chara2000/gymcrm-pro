const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);

async function checkSessions() {
  const localNow = new Date(Date.now() - 5 * 60 * 60 * 1000);
  const hoy = localNow.toISOString().split('T')[0];
  console.log("Checking for date:", hoy);

  const { data, error } = await supabase
    .from('sesiones_clase')
    .select('*')
    .eq('fecha', hoy);

  console.log("Sessions:", data?.length || 0, error);
  if (data && data.length > 0) {
    console.log(data);
  } else {
    // Check if there are any sessions at all
    const { data: all } = await supabase.from('sesiones_clase').select('*').limit(5);
    console.log("Any sessions?", all);
  }
}

checkSessions();
