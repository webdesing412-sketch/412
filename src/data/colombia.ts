import type { EmpresaConfig, TipoInmueble } from '../types/domain';

export interface MunicipioColombia {
  nombre: string;
  lat: number;
  lng: number;
  barrios: string[];
}

export interface DepartamentoColombia {
  nombre: string;
  municipios: MunicipioColombia[];
}

export const DEPARTAMENTOS_COLOMBIA: DepartamentoColombia[] = [
  {
    nombre: 'Cundinamarca / Bogotá D.C.',
    municipios: [
      {
        nombre: 'Bogotá D.C.',
        lat: 4.6665,
        lng: -74.0528,
        barrios: ['Rosales', 'Chicó Norte', 'Santa Bárbara', 'Chapinero Alto', 'Cedritos', 'Usaquén', 'Salitre', 'Colina Campestre'],
      },
      {
        nombre: 'Chía',
        lat: 4.8617,
        lng: -74.0586,
        barrios: ['Sindamanoy', 'Yerbabuena', 'Centro', 'La Balsa', 'Fagua'],
      },
      {
        nombre: 'Cajicá',
        lat: 4.9186,
        lng: -74.0278,
        barrios: ['Capellanía', 'Canelón', 'Calahorra', 'Centro'],
      },
    ],
  },
  {
    nombre: 'Antioquia',
    municipios: [
      {
        nombre: 'Medellín',
        lat: 6.2088,
        lng: -75.5659,
        barrios: ['El Poblado', 'Laureles', 'Manila', 'Provenza', 'Las Palmas', 'Envigado Límite', 'Belén', 'Castropol'],
      },
      {
        nombre: 'Rionegro',
        lat: 6.1219,
        lng: -75.4158,
        barrios: ['Llanogrande', 'San Antonio de Pereira', 'El Tablazo', 'Tres Puertas'],
      },
      {
        nombre: 'Envigado',
        lat: 6.1695,
        lng: -75.5877,
        barrios: ['Zúñiga', 'Loma del Escobero', 'La Magnolia', 'Alcalá'],
      },
    ],
  },
  {
    nombre: 'Valle del Cauca',
    municipios: [
      {
        nombre: 'Cali',
        lat: 3.4126,
        lng: -76.5441,
        barrios: ['Ciudad Jardín', 'Pance', 'Granada', 'El Peñón', 'Santa Teresita', 'Valle del Lili'],
      },
      {
        nombre: 'Jamundí',
        lat: 3.2614,
        lng: -76.5392,
        barrios: ['Alfaguara', 'Ciudad Country', 'Las Mercedes'],
      },
    ],
  },
  {
    nombre: 'Bolívar',
    municipios: [
      {
        nombre: 'Cartagena de Indias',
        lat: 10.4055,
        lng: -75.5535,
        barrios: ['Bocagrande', 'Castillogrande', 'Manga', 'Centro Histórico', 'Serena del Mar', 'Morros'],
      },
    ],
  },
  {
    nombre: 'Atlántico',
    municipios: [
      {
        nombre: 'Barranquilla',
        lat: 11.0041,
        lng: -74.807,
        barrios: ['Alto Prado', 'Villa Santos', 'Buenavista', 'El Golf', 'Riomar'],
      },
    ],
  },
  {
    nombre: 'Quindío',
    municipios: [
      {
        nombre: 'Armenia',
        lat: 4.5339,
        lng: -75.6811,
        barrios: ['La Castellana', 'Norte', 'Avenida Centenario', 'El Caimo'],
      },
      {
        nombre: 'Salento',
        lat: 4.6373,
        lng: -75.5705,
        barrios: ['Boquía', 'Vereda Palestina', 'Centro'],
      },
    ],
  },
  {
    nombre: 'Risaralda',
    municipios: [
      {
        nombre: 'Pereira',
        lat: 4.8133,
        lng: -75.6961,
        barrios: ['Álamos', 'Cerritos', 'Pinares', 'Circunvalar'],
      },
    ],
  },
  {
    nombre: 'Santander',
    municipios: [
      {
        nombre: 'Bucaramanga',
        lat: 7.1193,
        lng: -73.1227,
        barrios: ['Cabecera del Llano', 'Sotomayor', 'Lagos del Cacique', 'Ruitoque'],
      },
    ],
  },
  {
    nombre: 'Magdalena',
    municipios: [
      {
        nombre: 'Santa Marta',
        lat: 11.2408,
        lng: -74.199,
        barrios: ['El Rodadero', 'Bello Horizonte', 'Pozos Colorados', 'Centro'],
      },
    ],
  },
];

export const TIPOS_INMUEBLE: TipoInmueble[] = [
  'Apartamento',
  'Casa',
  'Casa Campestre',
  'Penthouse',
  'Oficina',
  'Local',
  'Lote',
  'Finca',
  'Bodega',
];

export const CARACTERISTICAS_INMUEBLE: string[] = [
  'Balcón o terraza panorámica',
  'Portería y vigilancia 24 horas',
  'Ascensor privado o principal',
  'Cocina integral abierta',
  'Zona verde y jardín interior',
  'Cuarto útil / depósito',
  'Estudio o sala de trabajo',
  'Piscina y zona húmeda',
  'Gimnasio dotado',
  'Chimenea funcional',
  'Circuito cerrado de TV',
  'Parqueadero de visitantes',
  'Planta eléctrica de suplencia',
  'Acceso pavimentado',
  'Aire acondicionado',
];

export const CIUDADES_DESTACADAS = [
  {
    ciudad: 'Bogotá D.C.',
    departamento: 'Cundinamarca / Bogotá D.C.',
    subtitulo: 'Rosales, Chicó, Santa Bárbara y Sabana Norte',
  },
  {
    ciudad: 'Medellín',
    departamento: 'Antioquia',
    subtitulo: 'El Poblado, Laureles, Envigado y Llanogrande',
  },
  {
    ciudad: 'Cartagena de Indias',
    departamento: 'Bolívar',
    subtitulo: 'Bocagrande, Serena del Mar y Centro Histórico',
  },
  {
    ciudad: 'Cali',
    departamento: 'Valle del Cauca',
    subtitulo: 'Ciudad Jardín, Pance y El Peñón',
  },
  {
    ciudad: 'Armenia',
    departamento: 'Quindío',
    subtitulo: 'Fincas cafeteras, Salento y condominios campestres',
  },
  {
    ciudad: 'Barranquilla',
    departamento: 'Atlántico',
    subtitulo: 'Alto Prado, Villa Santos y corredor corporativo',
  },
] as const;

export const DEFAULT_EMPRESA_CONFIG: EmpresaConfig = {
  nombreComercial: 'Raíz & Patrimonio',
  eslogan: 'Patrimonio inmobiliario con respaldo jurídico y alcance nacional en Colombia.',
  logoUrl: '',
  colorPrimario: '#1B4332',
  colorSecundario: '#9A3412',
  telefono: '+57 (601) 555 0190',
  whatsapp: '573001234567',
  correoContacto: 'contacto@raizypatrimonio.co',
  direccionOficina: 'Cra. 11 # 82-01, Oficina 604 · Bogotá D.C., Colombia',
  redesSociales: {
    instagram: 'https://instagram.com',
    facebook: 'https://facebook.com',
    linkedin: 'https://linkedin.com',
    youtube: 'https://youtube.com',
  },
  textoPresentacion:
    'Acompañamos a familias, empresas e inversionistas en la compraventa y arrendamiento de inmuebles en las principales ciudades y regiones de Colombia, integrando valoración comercial técnica, estudio de títulos y gestión patrimonial transparente.',
  politicaPrivacidad:
    'En cumplimiento de la Ley Estatutaria 1581 de 2012 y el Decreto 1377 de 2013 de la República de Colombia, los datos personales suministrados en nuestros formularios de contacto, visitas y captación serán tratados exclusivamente para la gestión comercial inmobiliaria solicitada, verificación de identidad y comunicación directa con asesores autorizados. El titular podrá ejercer sus derechos de acceso, rectificación y supresión escribiendo al correo institucional.',
  terminosCondiciones:
    'La información gráfica, áreas y valores publicados en este portal tienen carácter comercial informativo y están sujetos a verificación jurídica, estudio de títulos y disponibilidad actualizada al momento de la oferta formal.',
  mensajeWhatsappDefault:
    'Hola, estoy interesado en la propiedad con código {codigo}. Quisiera recibir más información.',
  porcentajeComisionDefault: 3,
  porcentajeAsesorDefault: 50,
  cloudinaryCloudName: '',
  cloudinaryUploadPreset: '',
  testimonios: [
    {
      nombre: 'Camila Restrepo',
      ciudad: 'Medellín, Antioquia',
      texto:
        'Vendimos nuestra casa en Llanogrande en seis semanas con acompañamiento completo en avalúo, visitas filtradas y escrituración notarial.',
    },
    {
      nombre: 'Alejandro Mendoza',
      ciudad: 'Bogotá D.C.',
      texto:
        'El equipo jurídico verificó toda la tradición del apartamento en Rosales antes de firmar promesa. Proceso claro y sin contratiempos.',
    },
    {
      nombre: 'Mariana Gómez',
      ciudad: 'Cartagena, Bolívar',
      texto:
        'Encontramos una inversión frente al mar en Bocagrande con proyección de renta verificada y administración transparente.',
    },
  ],
};

export function findDepartamentoCoords(
  departamento: string,
  municipio: string,
): { lat: number; lng: number } {
  const dep = DEPARTAMENTOS_COLOMBIA.find((d) => d.nombre === departamento);
  const mun = dep?.municipios.find((m) => m.nombre === municipio);
  if (mun) return { lat: mun.lat, lng: mun.lng };
  if (dep?.municipios[0]) {
    return { lat: dep.municipios[0].lat, lng: dep.municipios[0].lng };
  }
  return { lat: 4.6665, lng: -74.0528 };
}
