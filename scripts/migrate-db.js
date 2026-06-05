const { Client } = require('pg');

const dbPassword = process.argv[2] || process.env.DB_PASSWORD;

if (!dbPassword) {
  console.error('Error: Please provide the database password as an argument or set DB_PASSWORD env variable.');
  console.log('Usage: node scripts/migrate-db.js <password>');
  process.exit(1);
}

const connectionString = `postgresql://postgres:${encodeURIComponent(dbPassword)}@db.qvokalqntezwnmtbiygn.supabase.co:5432/postgres`;

const client = new Client({
  connectionString: connectionString,
  ssl: {
    rejectUnauthorized: false
  }
});

const migrationSql = `
  -- 1. Add missing columns to medidas_corporales
  ALTER TABLE public.medidas_corporales
    ADD COLUMN IF NOT EXISTS estatura_cm NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS grasa_corporal_pct NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS masa_muscular_kg NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS agua_corporal_pct NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS masa_osea_kg NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS grasa_visceral NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS metabolismo_basal NUMERIC(8,2),
    ADD COLUMN IF NOT EXISTS edad_corporal NUMERIC(5,2),
    ADD COLUMN IF NOT EXISTS origen TEXT DEFAULT 'manual';

  -- 2. Populate fallback values if null
  UPDATE public.medidas_corporales
  SET
    estatura_cm = COALESCE(estatura_cm, altura_cm),
    grasa_corporal_pct = COALESCE(grasa_corporal_pct, grasa_corporal),
    masa_muscular_kg = COALESCE(masa_muscular_kg, masa_muscular)
  WHERE estatura_cm IS NULL
     OR grasa_corporal_pct IS NULL
     OR masa_muscular_kg IS NULL;

  -- 3. Create helper function for alias synchronization
  CREATE OR REPLACE FUNCTION public.sincronizar_alias_medidas_corporales()
  RETURNS trigger
  LANGUAGE plpgsql
  SET search_path = public
  AS $$
  BEGIN
    NEW.altura_cm := COALESCE(NEW.altura_cm, NEW.estatura_cm);
    NEW.estatura_cm := COALESCE(NEW.estatura_cm, NEW.altura_cm);
    NEW.grasa_corporal := COALESCE(NEW.grasa_corporal, NEW.grasa_corporal_pct);
    NEW.grasa_corporal_pct := COALESCE(NEW.grasa_corporal_pct, NEW.grasa_corporal);
    NEW.masa_muscular := COALESCE(NEW.masa_muscular, NEW.masa_muscular_kg);
    NEW.masa_muscular_kg := COALESCE(NEW.masa_muscular_kg, NEW.masa_muscular);
    NEW.origen := COALESCE(NEW.origen, 'manual');
    RETURN NEW;
  END;
  $$;

  -- 4. Re-create the sync trigger
  DROP TRIGGER IF EXISTS medidas_corporales_sync_alias ON public.medidas_corporales;
  CREATE TRIGGER medidas_corporales_sync_alias
    BEFORE INSERT OR UPDATE ON public.medidas_corporales
    FOR EACH ROW
    EXECUTE FUNCTION public.sincronizar_alias_medidas_corporales();

  -- 5. Reload schema cache for PostgREST
  NOTIFY pgrst, 'reload schema';
`;

async function run() {
  console.log('Connecting to Supabase PostgreSQL database...');
  await client.connect();
  console.log('Connected! Running SQL migration...');
  await client.query(migrationSql);
  console.log('Migration successfully applied and PostgREST schema cache reloaded!');
  await client.end();
}

run().catch(err => {
  console.error('Migration failed:', err);
  process.exit(1);
});
