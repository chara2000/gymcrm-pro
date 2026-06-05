require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  const { data: members, error } = await supabase
    .from('miembros')
    .select('id, perfil_id, perfiles:perfiles!miembros_perfil_id_fkey(nombre_completo, email)');

  if (error) {
    console.error('Error fetching members:', error);
    return;
  }

  console.log('Members list:');
  members.forEach(m => {
    const perfil = Array.isArray(m.perfiles) ? m.perfiles[0] : m.perfiles;
    console.log(`Member ID: ${m.id} | Perfil ID: ${m.perfil_id} | Name: ${perfil?.nombre_completo} | Email: ${perfil?.email}`);
  });
}

run().catch(console.error);
