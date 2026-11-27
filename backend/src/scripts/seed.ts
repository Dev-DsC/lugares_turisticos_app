import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { env } from '../config/env';
import { connectDB, disconnectDB } from '../db';
import { Lugar, recalcularValoracion, type Categoria } from '../models/lugar.model';
import { Usuario, type Rol } from '../models/usuario.model';

const COST = 12;

interface ResenaSeed {
  /** índice en REVISORES */
  u: number;
  p: number;
  texto: string;
}

interface LugarSeed {
  nombre: string;
  descripcion: string;
  ciudad: string;
  pais: string;
  categoria: Categoria;
  imagen: string;
  ubicacion: { lat: number; lng: number };
  resenas: ResenaSeed[];
}

const REVISORES = [
  { nombre: 'Lucía Fernández', email: 'lucia.fernandez@lugares.test' },
  { nombre: 'Carlos Méndez', email: 'carlos.mendez@lugares.test' },
  { nombre: 'Marta Ruiz', email: 'marta.ruiz@lugares.test' },
  { nombre: 'Javier Torres', email: 'javier.torres@lugares.test' },
];

const WM = 'https://upload.wikimedia.org/wikipedia/commons/thumb';

const LUGARES: LugarSeed[] = [
  {
    nombre: 'Kioto',
    descripcion:
      'Antigua capital imperial de Japón, famosa por sus más de mil templos, sus jardines zen y los barrios de geishas como Gion. El Kinkaku-ji, el Pabellón Dorado, es una de sus imágenes más icónicas.',
    ciudad: 'Kioto',
    pais: 'Japón',
    categoria: 'cultural',
    imagen: `${WM}/0/01/Water_reflection_of_Kinkaku-ji_Temple_with_blue_sky_and_white_clouds%2C_Kyoto%2C_Japan.jpg/1280px-Water_reflection_of_Kinkaku-ji_Temple_with_blue_sky_and_white_clouds%2C_Kyoto%2C_Japan.jpg`,
    ubicacion: { lat: 35.0116, lng: 135.7681 },
    resenas: [
      { u: 0, p: 5, texto: 'Una ciudad que te atrapa. Madrugar para ver Fushimi Inari casi sin gente valió totalmente la pena.' },
      { u: 1, p: 5, texto: 'Templos, té matcha y callejones preciosos. Volvería mañana mismo.' },
      { u: 2, p: 4, texto: 'Preciosa, pero en temporada de cerezos hay muchísima gente. Conviene reservar con tiempo.' },
      { u: 3, p: 5, texto: 'El Pabellón Dorado reflejado en el lago es todavía más bonito en persona.' },
    ],
  },
  {
    nombre: 'Machu Picchu',
    descripcion:
      'Ciudadela inca del siglo XV situada en lo alto de los Andes, a más de 2.400 metros de altitud. Es una de las nuevas siete maravillas del mundo y Patrimonio de la Humanidad.',
    ciudad: 'Cusco',
    pais: 'Perú',
    categoria: 'historico',
    imagen: `${WM}/9/9f/99_-_Machu_Picchu_-_Juin_2009.edit3.jpg/1280px-99_-_Machu_Picchu_-_Juin_2009.edit3.jpg`,
    ubicacion: { lat: -13.1631, lng: -72.545 },
    resenas: [
      { u: 0, p: 5, texto: 'Ver amanecer entre la niebla sobre las ruinas es una experiencia que no se olvida.' },
      { u: 1, p: 5, texto: 'Hicimos el Camino Inca y llegar por la Puerta del Sol fue emocionante. Muy bien organizado.' },
      { u: 3, p: 4, texto: 'Impresionante, aunque las entradas se agotan semanas antes y el tren sale caro.' },
    ],
  },
  {
    nombre: 'Islas Galápagos',
    descripcion:
      'Archipiélago volcánico del Pacífico que inspiró la teoría de la evolución de Darwin. Sus especies únicas, como las tortugas gigantes y las iguanas marinas, se dejan observar de muy cerca.',
    ciudad: 'Puerto Ayora',
    pais: 'Ecuador',
    categoria: 'naturaleza',
    imagen: `${WM}/9/9c/Paisaje_en_Cerro_Brujo%2C_isla_de_San_Crist%C3%B3bal%2C_islas_Gal%C3%A1pagos%2C_Ecuador%2C_2015-07-24%2C_DD_116.JPG/1280px-Paisaje_en_Cerro_Brujo%2C_isla_de_San_Crist%C3%B3bal%2C_islas_Gal%C3%A1pagos%2C_Ecuador%2C_2015-07-24%2C_DD_116.JPG`,
    ubicacion: { lat: -0.9538, lng: -90.9656 },
    resenas: [
      { u: 1, p: 5, texto: 'Nadar con lobos marinos y tortugas es de lo mejor que he hecho en la vida.' },
      { u: 2, p: 5, texto: 'Los animales no te temen. Un paraíso para quien ama la naturaleza.' },
      { u: 3, p: 4, texto: 'Mágico, pero es un destino caro y hay que respetar muchas normas, lo cual está genial.' },
      { u: 0, p: 4, texto: 'Recomiendo ir en un crucero pequeño para llegar a las islas más aisladas.' },
    ],
  },
  {
    nombre: 'Cartagena de Indias',
    descripcion:
      'Ciudad colonial amurallada a orillas del Caribe colombiano. Sus calles empedradas, balcones llenos de flores y fortalezas como San Felipe de Barajas hacen de ella un destino inolvidable.',
    ciudad: 'Cartagena',
    pais: 'Colombia',
    categoria: 'ciudad',
    imagen: `${WM}/b/be/Sector_Antiguo_de_Cartagena%2C_Colombia_03.jpg/1280px-Sector_Antiguo_de_Cartagena%2C_Colombia_03.jpg`,
    ubicacion: { lat: 10.391, lng: -75.4794 },
    resenas: [
      { u: 2, p: 5, texto: 'Pasear por el centro amurallado al atardecer es puro encanto. La comida, riquísima.' },
      { u: 0, p: 4, texto: 'Preciosa y llena de vida, aunque en las horas centrales el calor es sofocante.' },
      { u: 1, p: 4, texto: 'Muy buen ambiente por la noche. Ojo con los vendedores insistentes en la playa.' },
    ],
  },
  {
    nombre: 'Santorini',
    descripcion:
      'Isla griega del mar Egeo de origen volcánico, conocida por sus casas blancas con cúpulas azules encaramadas sobre el acantilado. Los atardeceres en Oia son famosos en todo el mundo.',
    ciudad: 'Oia',
    pais: 'Grecia',
    categoria: 'playa',
    imagen: `${WM}/2/27/1000_Three_domes_of_Oia_in_Santorini_Photo_by_Giles_Laurent.jpg/1280px-1000_Three_domes_of_Oia_in_Santorini_Photo_by_Giles_Laurent.jpg`,
    ubicacion: { lat: 36.3932, lng: 25.4615 },
    resenas: [
      { u: 3, p: 5, texto: 'El atardecer desde Oia no tiene comparación. Merece cada euro.' },
      { u: 0, p: 4, texto: 'Hermosísima, pero muy masificada en verano y bastante cara.' },
      { u: 2, p: 3, texto: 'Bonita, aunque las playas de arena negra no son lo que esperaba. Las vistas, eso sí, espectaculares.' },
      { u: 1, p: 5, texto: 'Alquilamos un quad y recorrimos la isla entera. Los vinos locales, una sorpresa.' },
    ],
  },
  {
    nombre: 'Torres del Paine',
    descripcion:
      'Parque nacional de la Patagonia chilena con imponentes torres de granito, glaciares y lagos de color turquesa. Ofrece algunas de las mejores rutas de senderismo del mundo, como el circuito W.',
    ciudad: 'Puerto Natales',
    pais: 'Chile',
    categoria: 'montana',
    imagen: `${WM}/7/76/Cuernos_del_Paine_in_Torres_del_Paine_National_Park.jpg/1280px-Cuernos_del_Paine_in_Torres_del_Paine_National_Park.jpg`,
    ubicacion: { lat: -50.9423, lng: -73.4068 },
    resenas: [
      { u: 3, p: 5, texto: 'El circuito W es duro pero espectacular. Ver las torres al amanecer fue de lo mejor del viaje.' },
      { u: 1, p: 5, texto: 'Paisajes de otro planeta. Llevad ropa para las cuatro estaciones en un solo día.' },
      { u: 2, p: 4, texto: 'Increíble, aunque el viento patagónico puede ser agotador. Reservad los refugios con antelación.' },
    ],
  },
  {
    nombre: 'Sagrada Familia',
    descripcion:
      'Basílica obra maestra de Antoni Gaudí, en construcción desde 1882. Su interior, con columnas que imitan árboles y vidrieras de colores, resulta sencillamente impresionante.',
    ciudad: 'Barcelona',
    pais: 'España',
    categoria: 'cultural',
    imagen: `${WM}/7/74/Sagrada_Familia_March_2015-10a.jpg/1280px-Sagrada_Familia_March_2015-10a.jpg`,
    ubicacion: { lat: 41.4036, lng: 2.1744 },
    resenas: [
      { u: 0, p: 5, texto: 'Entrar y ver la luz de las vidrieras en las columnas me dejó sin palabras.' },
      { u: 2, p: 5, texto: 'Merece la pena subir a las torres. Comprad la entrada online con antelación.' },
      { u: 1, p: 4, texto: 'Impresionante por dentro; por fuera hay mucha cola y gente haciendo fotos.' },
      { u: 3, p: 4, texto: 'La audioguía está muy bien y ayuda a entender el simbolismo de cada fachada.' },
    ],
  },
  {
    nombre: 'Tulum',
    descripcion:
      'Ciudad amurallada maya situada sobre un acantilado frente al mar Caribe, en la costa de Quintana Roo. Combina ruinas milenarias con playas de arena blanca y aguas cristalinas.',
    ciudad: 'Tulum',
    pais: 'México',
    categoria: 'playa',
    imagen: `${WM}/c/c3/Ruins_of_Tulum%2C_QR.jpg/1280px-Ruins_of_Tulum%2C_QR.jpg`,
    ubicacion: { lat: 20.2114, lng: -87.4654 },
    resenas: [
      { u: 2, p: 5, texto: 'Ruinas frente al mar turquesa. Fuimos a primera hora y casi no había nadie.' },
      { u: 3, p: 4, texto: 'Muy bonito, aunque el calor aprieta y la zona hotelera se ha vuelto cara.' },
      { u: 0, p: 5, texto: 'Los cenotes cercanos son un plan perfecto después de visitar las ruinas.' },
    ],
  },
  {
    nombre: 'Petra',
    descripcion:
      'Ciudad nabatea excavada en la roca rosada del desierto jordano. Se accede por el Siq, un estrecho cañón que desemboca en el imponente Tesoro, Al-Khazneh.',
    ciudad: 'Wadi Musa',
    pais: 'Jordania',
    categoria: 'historico',
    imagen: `${WM}/4/40/Al-Khazneh_%28The_Treasury%29_2%2C_Petra%2C_Jordan.jpg/1280px-Al-Khazneh_%28The_Treasury%29_2%2C_Petra%2C_Jordan.jpg`,
    ubicacion: { lat: 30.3285, lng: 35.4444 },
    resenas: [
      { u: 1, p: 5, texto: 'Salir del Siq y encontrarte de frente con el Tesoro es un momento mágico.' },
      { u: 0, p: 5, texto: 'Dedicad al menos dos días: el Monasterio exige subir muchos escalones, pero las vistas lo compensan.' },
      { u: 3, p: 4, texto: 'Fascinante. Llevad mucha agua y calzado cómodo; la visita es larga.' },
    ],
  },
  {
    nombre: 'Lago Moraine',
    descripcion:
      'Lago glaciar de aguas azul turquesa rodeado por diez picos nevados, en el Parque Nacional Banff de las Rocosas canadienses. Su belleza lo convirtió en uno de los lugares más fotografiados del país.',
    ciudad: 'Lake Louise',
    pais: 'Canadá',
    categoria: 'montana',
    imagen: `${WM}/4/4a/Moraine_Lake_panorama.jpg/1280px-Moraine_Lake_panorama.jpg`,
    ubicacion: { lat: 51.3217, lng: -116.186 },
    resenas: [
      { u: 2, p: 5, texto: 'El color del agua parece irreal. Subir a la roca al amanecer es obligatorio.' },
      { u: 0, p: 5, texto: 'Alquilar una canoa en el lago fue el mejor plan. Precioso en cualquier época.' },
      { u: 3, p: 4, texto: 'Espectacular, pero el acceso en coche está restringido y hay que ir en lanzadera.' },
    ],
  },
  {
    nombre: 'Los Ángeles',
    descripcion:
      'Metrópoli californiana del cine y la música, con playas como Santa Mónica, el letrero de Hollywood y una escena gastronómica inmensa. Es una ciudad extensa y diversa, ideal para recorrer en coche.',
    ciudad: 'Los Ángeles',
    pais: 'Estados Unidos',
    categoria: 'ciudad',
    imagen: `${WM}/e/e4/Skyline_of_Los_Angeles%2C_Downtown_Los_Angeles%2C_California_13.jpg/1280px-Skyline_of_Los_Angeles%2C_Downtown_Los_Angeles%2C_California_13.jpg`,
    ubicacion: { lat: 34.0522, lng: -118.2437 },
    resenas: [
      { u: 1, p: 4, texto: 'Mucho más que Hollywood: Griffith Observatory al atardecer y los tacos de Boyle Heights, geniales.' },
      { u: 3, p: 3, texto: 'Hace falta coche sí o sí y el tráfico es una pesadilla, pero las playas compensan.' },
      { u: 2, p: 4, texto: 'Ciudad enorme y variada. Santa Mónica y Venice Beach me encantaron.' },
    ],
  },
];

async function upsertUsuario(nombre: string, email: string, password: string, role: Rol, actualizarPassword: boolean) {
  const emailNorm = email.trim().toLowerCase();
  const existente = await Usuario.findOne({ email: emailNorm });
  if (existente) {
    existente.nombre = nombre;
    existente.role = role;
    if (actualizarPassword) existente.passwordHash = await bcrypt.hash(password, COST);
    await existente.save();
    return existente;
  }
  return Usuario.create({ nombre, email: emailNorm, passwordHash: await bcrypt.hash(password, COST), role });
}

async function main(): Promise<void> {
  await connectDB();
  await Promise.all([Lugar.init(), Usuario.init()]);

  const admin = await upsertUsuario(env.ADMIN_NOMBRE, env.ADMIN_EMAIL, env.ADMIN_PASSWORD, 'admin', true);
  await upsertUsuario(env.DEMO_NOMBRE, env.DEMO_EMAIL, env.DEMO_PASSWORD, 'user', true);
  const revisores: Awaited<ReturnType<typeof upsertUsuario>>[] = [];
  for (const r of REVISORES) {
    revisores.push(await upsertUsuario(r.nombre, r.email, randomBytes(18).toString('base64url'), 'user', false));
  }

  let n = 0;
  for (const [i, datos] of LUGARES.entries()) {
    const { resenas, ...campos } = datos;
    const lugar =
      (await Lugar.findOne({ nombre: campos.nombre }).collation({ locale: 'es', strength: 2 })) ?? new Lugar(campos);
    lugar.set({ ...campos, autor: admin._id });
    lugar.comentarios.splice(0, lugar.comentarios.length);
    resenas.forEach((r, j) => {
      const dias = 5 + ((i * 7 + j * 11) % 150);
      lugar.comentarios.push({
        texto: r.texto,
        puntuacion: r.p,
        autor: revisores[r.u]._id,
        fechaCreacion: new Date(Date.now() - dias * 86_400_000),
      });
    });
    recalcularValoracion(lugar);
    await lugar.save();
    n++;
    console.log(`  ${lugar.nombre}: ${lugar.valoracionPromedio} (${lugar.totalValoraciones} reseñas)`);
  }

  console.log(`Seed completado: 2 cuentas (admin y demo), ${revisores.length} reseñadores, ${n} lugares.`);
}

main()
  .catch((err) => {
    console.error('Error en el seed:', err);
    process.exitCode = 1;
  })
  .finally(() => disconnectDB());
