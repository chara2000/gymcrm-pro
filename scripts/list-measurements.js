require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  const { data, error } = await supabase
    .from('medidas_corporales')
    .select(`
      id,
      miembro_id,
      fecha,
      peso_kg,
      grasa_corporal,
      grasa_corporal_pct,
      masa_muscular,
      masa_muscular_kg,
      agua_corporal_pct,
      origen,
      miembros(
        id,
        perfiles:perfiles!miembros_perfil_id_fkey(nombre_completo)
      )
    `)
    .order('creado_en', { ascending: false })
    .limit(10);

  if (error) {
    console.error('Error fetching measurements:', error);
    return;
  }

  console.log('Last 10 measurements:');
  data.forEach((row, i) => {
    const miembro = Array.isArray(row.miembros) ? row.miembros[0] : row.miembros;
    const perfil = miembro?.perfiles;
    const nombre = Array.isArray(perfil) ? perfil[0]?.nombre_completo : perfil?.nombre_completo;
    console.log(`\n--- Measure ${i+1} ---`);
    console.log(`ID: ${row.id}`);
    console.log(`Miembro ID: ${row.miembro_id} (${nombre || 'unknown'})`);
    console.log(`Fecha: ${row.fecha}`);
    console.log(`Origen: ${row.origen}`);
    console.log(`Peso: ${row.peso_kg} | Grasa (raw/pct): ${row.grasa_corporal} / ${row.grasa_corporal_pct}`);
    console.log(`Músculo (raw/kg): ${row.masa_muscular} / ${row.masa_muscular_kg}`);
    console.log(`Agua %: ${row.agua_corporal_pct}`);
  });
}

run().catch(console.error);
