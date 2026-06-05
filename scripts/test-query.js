const { createClient } = require('@supabase/supabase-js');
const client = createClient(
  'https://qvokalqntezwnmtbiygn.supabase.co',
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InF2b2thbHFudGV6d25tdGJpeWduIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc3ODUzOTAxMiwiZXhwIjoyMDk0MTE1MDEyfQ.rWtkv9_ygRI-iCKNDheUeGP9xgszuMYwdk4sgT5-Y4c'
);

async function main() {
  // 1. Check the 2 members with assigned trainers + their perfil data (for gimnasio_id)
  console.log('=== Members with trainers + perfil gimnasio_id ===');
  const { data: miembros } = await client
    .from('miembros')
    .select('id, perfil_id, entrenador_asignado, gimnasio_id')
    .not('entrenador_asignado', 'is', null);
  console.log(JSON.stringify(miembros, null, 2));

  // 2. Check each member's perfil (gymnasio_id must be non-null for RLS to work)
  for (const m of miembros || []) {
    const { data: perfil } = await client
      .from('perfiles')
      .select('id, nombre_completo, email, rol, gimnasio_id')
      .eq('id', m.perfil_id)
      .maybeSingle();
    console.log(`\nPerfil for miembro ${m.id}:`, perfil);
  }

  // 3. Test what entrenador MAXIMILIANO (id=5f7549e6) sees when querying miembros with his user
  // (Simulate the mobile query using the trainer's auth.uid())
  const trainerId = '5f7549e6-c9f4-48df-b533-5dcd34f73f9c';
  console.log('\n=== Miembros assigned to trainer MAXIMILIANO ===');
  const { data: assigned, error: aErr } = await client
    .from('miembros')
    .select('id, perfil_id, entrenador_asignado, gimnasio_id')
    .eq('entrenador_asignado', trainerId);
  if (aErr) console.error('Error:', aErr);
  else console.log(JSON.stringify(assigned, null, 2));

  // 4. Check trainers table existence
  console.log('\n=== Trainers table entries ===');
  const { data: trainers, error: tErr } = await client.from('trainers').select('*');
  if (tErr) console.error('Trainers table error:', tErr.message);
  else console.log(JSON.stringify(trainers, null, 2));

  // 5. Check horarios_clase data and entrenador_id for the duplicates issue
  console.log('\n=== horarios_clase with entrenador_id ===');
  const { data: horarios } = await client
    .from('horarios_clase')
    .select('id, entrenador_id, tipo_clase_id, sala, hora_inicio, hora_fin')
    .limit(10);
  console.log(JSON.stringify(horarios, null, 2));
}

main().catch(console.error);
