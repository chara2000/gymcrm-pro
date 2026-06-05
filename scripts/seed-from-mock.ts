import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env.local') });

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceRoleKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseServiceRoleKey);

const GYM_ID = '88888888-8888-4888-a888-888888888888';

const MEMBERS = [
  { id: 1, name: "Valentina Ríos",    email: "vale@gmail.com",   plan: "VIP",      status: "active",   tier: "gold",   avatar: "VR", color: "#E8FF00", visits: 28, churn: 12, joined: "Ene 2024", lastVisit: "hoy",          memberCode: "GYM-A1B2C3", trainer: "Carlos M.", daysLeft: 18, phone: "+57 300 123 4567", goal: "Masa muscular",       points: 1240 },
  { id: 2, name: "Sebastián Torres",  email: "seba@gmail.com",   plan: "Completo", status: "active",   tier: "silver", avatar: "ST", color: "#00FFC2", visits: 15, churn: 45, joined: "Mar 2024", lastVisit: "hace 3 días",   memberCode: "GYM-D4E5F6", trainer: "Laura P.",  daysLeft: 5,  phone: "+57 301 234 5678", goal: "Pérdida de peso",     points: 680  },
  { id: 3, name: "Gabriela Mora",     email: "gaby@gmail.com",   plan: "Básico",   status: "active",   tier: "bronze", avatar: "GM", color: "#FF4D00", visits: 8,  churn: 72, joined: "Abr 2024", lastVisit: "hace 12 días",  memberCode: "GYM-G7H8I9", trainer: "—",         daysLeft: 2,  phone: "+57 302 345 6789", goal: "Resistencia",         points: 210  },
  { id: 4, name: "Andrés Castillo",   email: "andres@gmail.com", plan: "VIP",      status: "active",   tier: "elite",  avatar: "AC", color: "#a855f7", visits: 32, churn: 8,  joined: "Jun 2023", lastVisit: "hoy",          memberCode: "GYM-J1K2L3", trainer: "Carlos M.", daysLeft: 22, phone: "+57 303 456 7890", goal: "Rendimiento atlético",points: 3850 },
  { id: 5, name: "Mariana Ospina",    email: "mari@gmail.com",   plan: "Anual",    status: "inactive", tier: "silver", avatar: "MO", color: "#3b82f6", visits: 4,  churn: 88, joined: "Feb 2024", lastVisit: "hace 21 días",  memberCode: "GYM-M4N5O6", trainer: "Laura P.",  daysLeft: 0,  phone: "+57 304 567 8901", goal: "Flexibilidad",        points: 95   },
  { id: 6, name: "Felipe Vargas",     email: "felipe@gmail.com", plan: "Completo", status: "active",   tier: "bronze", avatar: "FV", color: "#f59e0b", visits: 19, churn: 31, joined: "May 2024", lastVisit: "ayer",          memberCode: "GYM-P7Q8R9", trainer: "Marco D.",  daysLeft: 14, phone: "+57 305 678 9012", goal: "Definición",          points: 445  },
];

const STAFF = [
  { id: 1, name: "Carlos Mendoza",  role: "trainer",      avatar: "CM", color: "#E8FF00", specialties: ["CrossFit","Spinning","Fuerza"], classes: 18, clients: 24, rating: 4.9, phone: "+57 311 111 1111", status: "active", salary: 2800000, commission: 420000 },
  { id: 2, name: "Laura Pedraza",   role: "trainer",      avatar: "LP", color: "#00FFC2", specialties: ["Yoga","Pilates","Meditación"],  classes: 14, clients: 18, rating: 4.8, phone: "+57 322 222 2222", status: "active", salary: 2500000, commission: 310000 },
  { id: 3, name: "Marco Díaz",      role: "trainer",      avatar: "MD", color: "#FF4D00", specialties: ["Boxing","HIIT","Funcional"],    classes: 16, clients: 20, rating: 4.7, phone: "+57 333 333 3333", status: "active", salary: 2600000, commission: 380000 },
  { id: 4, name: "Sofía Ramírez",   role: "receptionist", avatar: "SR", color: "#a855f7", specialties: ["Atención al cliente"],          classes: 0,  clients: 0,  rating: 4.9, phone: "+57 344 444 4444", status: "active", salary: 1800000, commission: 0 },
  { id: 5, name: "Diego Herrera",   role: "admin",        avatar: "DH", color: "#3b82f6", specialties: ["Administración","Contabilidad"],classes: 0,  clients: 0,  rating: 0,   phone: "+57 355 555 5555", status: "active", salary: 3200000, commission: 0 },
];

const PRODUCTS = [
  { id: 1, name: "Whey Protein 2kg",       category: "Suplementos", price: 145000, cost: 85000,  stock: 24, minStock: 5,  sku: "SUP-001", status: "ok",  image: "🥛" },
  { id: 2, name: "Creatina Monoh. 300g",   category: "Suplementos", price: 65000,  cost: 38000,  stock: 3,  minStock: 5,  sku: "SUP-002", status: "low", image: "💊" },
  { id: 3, name: "Camiseta PowerFit S",    category: "Ropa",        price: 45000,  cost: 22000,  stock: 18, minStock: 10, sku: "ROP-001", status: "ok",  image: "👕" },
  { id: 4, name: "Camiseta PowerFit M",    category: "Ropa",        price: 45000,  cost: 22000,  stock: 12, minStock: 10, sku: "ROP-002", status: "ok",  image: "👕" },
  { id: 5, name: "Guantes de Box S/M",     category: "Accesorios",  price: 85000,  cost: 45000,  stock: 8,  minStock: 4,  sku: "ACC-001", status: "ok",  image: "🥊" },
  { id: 6, name: "Botella Termo 750ml",    category: "Accesorios",  price: 35000,  cost: 18000,  stock: 0,  minStock: 8,  sku: "ACC-002", status: "out", image: "🍶" },
  { id: 7, name: "Barra Proteica",         category: "Nutrición",   price: 8000,   cost: 4000,   stock: 60, minStock: 20, sku: "NUT-001", status: "ok",  image: "🍫" },
  { id: 8, name: "Guayos CrossFit 42",     category: "Calzado",     price: 220000, cost: 140000, stock: 2,  minStock: 3,  sku: "CAL-001", status: "low", image: "👟" },
];

const LEADS = [
  { id: 1, name: "Carolina Pinto",   phone: "+57 310 111 2222", source: "Instagram",  interest: "VIP",      notes: "Quiere empezar en junio",    days: 1  },
  { id: 2, name: "Tomás Agudelo",    phone: "+57 311 222 3333", source: "Referido",   interest: "Completo", notes: "Lo refirió Felipe Vargas",    days: 2  },
  { id: 3, name: "Natalia Gómez",    phone: "+57 312 333 4444", source: "Google",     interest: "Básico",   notes: "Precio es factor clave",      days: 3  },
  { id: 4, name: "Ricardo Salazar",  phone: "+57 313 444 5555", source: "Walk-in",    interest: "VIP",      notes: "Viene de otro gimnasio",      days: 1  },
  { id: 5, name: "Paola Suárez",     phone: "+57 314 555 6666", source: "Facebook",   interest: "Anual",    notes: "Tour agendado para viernes",  days: 4  },
  { id: 6, name: "Juan Bermúdez",    phone: "+57 315 666 7777", source: "WhatsApp",   interest: "Completo", notes: "Espera propuesta de precio",  days: 2  },
  { id: 7, name: "Andrea Velásquez", phone: "+57 316 777 8888", source: "Instagram",  interest: "VIP",      notes: "Muy interesada en entrenador",days: 5  },
  { id: 8, name: "Camilo Restrepo",  phone: "+57 317 888 9999", source: "Referido",   interest: "Básico",   notes: "Estudiante universitario",    days: 6  },
];

const EXERCISES = [
  { id: 1, name: "Sentadilla con barra",  muscle: ["Cuádriceps","Glúteos"],     equipment: ["Barra","Rack"],      difficulty: "intermediate", video: true },
  { id: 2, name: "Press de banca",        muscle: ["Pecho","Tríceps"],          equipment: ["Barra","Banco"],     difficulty: "intermediate", video: true },
  { id: 3, name: "Peso muerto",           muscle: ["Isquiotibiales","Espalda"], equipment: ["Barra"],             difficulty: "advanced",     video: true },
  { id: 4, name: "Dominadas",             muscle: ["Dorsal","Bíceps"],          equipment: ["Barra fija"],        difficulty: "intermediate", video: true },
  { id: 5, name: "Plancha",              muscle: ["Core","Abdomen"],           equipment: ["Suelo"],             difficulty: "beginner",     video: false },
  { id: 6, name: "Burpees",              muscle: ["Full body"],                equipment: ["Suelo"],             difficulty: "high",         video: true },
  { id: 7, name: "Curl de bíceps",       muscle: ["Bíceps"],                  equipment: ["Mancuernas"],        difficulty: "beginner",     video: true },
  { id: 8, name: "Extensión de tríceps", muscle: ["Tríceps"],                 equipment: ["Polea alta"],        difficulty: "beginner",     video: true },
];

async function seed() {
  console.log('Starting seed process...');

  // 1. Ensure Gym exists
  const { data: gym } = await supabase.from('gimnasios').select('id').eq('id', GYM_ID).single();
  if (!gym) {
    console.log('Creating demo gym...');
    await supabase.from('gimnasios').insert({
      id: GYM_ID,
      nombre: 'PowerFit Gym',
      ciudad: 'Bogotá',
      pais: 'Colombia',
      color_marca: '#E8FF00',
      capacidad_maxima: 350
    });
  }

  // 2. Seed Staff (Perfiles)
  console.log('Seeding staff...');
  for (const s of STAFF) {
    const { data: profile } = await supabase.from('perfiles').upsert({
      id: `00000000-0000-0000-0000-00000000000${s.id}`, // Mock UUIDs for profiles
      nombre_completo: s.name,
      email: `${s.name.toLowerCase().replace(' ', '.')}@powerfit.com`,
      rol: s.role,
      gimnasio_id: GYM_ID,
      telefono: s.phone,
    }, { onConflict: 'id' }).select().single();
  }

  // 3. Seed Products
  console.log('Seeding products...');
  for (const p of PRODUCTS) {
    await supabase.from('productos').upsert({
      gimnasio_id: GYM_ID,
      nombre: p.name,
      categoria: p.category,
      precio: p.price,
      costo: p.cost,
      stock: p.stock,
      stock_minimo: p.minStock,
      sku: p.sku,
      url_imagen: p.image, // Using emoji as placeholder
    }, { onConflict: 'sku' });
  }

  // 4. Seed Exercises
  console.log('Seeding exercises...');
  for (const ex of EXERCISES) {
    await supabase.from('ejercicios').upsert({
      gimnasio_id: GYM_ID,
      nombre: ex.name,
      grupo_muscular: ex.muscle,
      equipo: ex.equipment,
      dificultad: ex.difficulty,
    }, { onConflict: 'nombre, gimnasio_id' });
  }

  // 5. Seed Leads
  console.log('Seeding leads...');
  for (const l of LEADS) {
    await supabase.from('leads').insert({
      gimnasio_id: GYM_ID,
      nombre_completo: l.name,
      telefono: l.phone,
      fuente: l.source.toLowerCase() as any,
      interesado_en: l.interest,
      notas: l.notes,
      estado: 'nuevo'
    });
  }

  // 6. Seed Members (Requires perfiles first)
  console.log('Seeding members...');
  for (const m of MEMBERS) {
    // Create profile first
    const profileId = `00000000-0000-0000-1000-00000000000${m.id}`;
    await supabase.from('perfiles').upsert({
      id: profileId,
      nombre_completo: m.name,
      email: m.email,
      rol: 'miembro',
      gimnasio_id: GYM_ID,
      telefono: m.phone,
    }, { onConflict: 'id' });

    await supabase.from('miembros').upsert({
      perfil_id: profileId,
      gimnasio_id: GYM_ID,
      codigo_miembro: m.memberCode,
      estado: m.status as any,
      tier: m.tier as any,
      puntos: m.points,
      objetivos: [m.goal],
    }, { onConflict: 'codigo_miembro' });
  }

  console.log('Seed completed successfully!');
}

seed().catch(err => {
  console.error('Seed failed:', err);
  process.exit(1);
});
