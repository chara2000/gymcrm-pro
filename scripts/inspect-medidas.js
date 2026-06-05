require('dotenv').config({ path: '.env.local' });
const { createClient } = require('@supabase/supabase-js');

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

async function run() {
  // Fetch last 10 records to see actual column values
  const { data, error } = await supabase
    .from('medidas_corporales')
    .select('*')
    .order('creado_en', { ascending: false })
    .limit(5);

  if (error) {
    console.error('Error fetching:', error);
    return;
  }

  console.log('Last 5 medidas records:');
  data.forEach((row, i) => {
    console.log(`\n--- Record ${i+1} (id: ${row.id}) ---`);
    console.log('miembro_id:', row.miembro_id);
    console.log('fecha:', row.fecha);
    console.log('peso_kg:', row.peso_kg);
    console.log('altura_cm:', row.altura_cm, '  estatura_cm:', row.estatura_cm);
    console.log('grasa_corporal:', row.grasa_corporal, '  grasa_corporal_pct:', row.grasa_corporal_pct);
    console.log('masa_muscular:', row.masa_muscular, '  masa_muscular_kg:', row.masa_muscular_kg);
    console.log('agua_corporal_pct:', row.agua_corporal_pct);
    console.log('masa_osea_kg:', row.masa_osea_kg);
    console.log('grasa_visceral:', row.grasa_visceral);
    console.log('metabolismo_basal:', row.metabolismo_basal);
    console.log('edad_corporal:', row.edad_corporal);
    console.log('imc:', row.imc);
    console.log('origen:', row.origen);
  });
}

run().catch(console.error);
