import swaggerJSDoc from 'swagger-jsdoc';
import { config } from '../config/index.js';
import { NODE_ENVIRONMENTS } from '../constants/index.js';

const INTERNAL_PATHS = ['/api/mocks', '/loggerTest'];
const INTERNAL_TAGS = ['Mocks', 'Logger'];

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'ShipNow API',
      version: '1.0.0',
      description:
        'API REST de ShipNow para la gestión de logística y envíos: usuarios, comercios, pedidos y entregas, con respuestas de error con un formato unificado.',
    },
    servers: [
      {
        url: `http://localhost:${config.port}`,
        description: 'Servidor local',
      },
    ],
    tags: [
      { name: 'Users', description: 'Alta, consulta, modificación y baja de usuarios, y carga de sus documentos.' },
      { name: 'Stores', description: 'Comercios: alta, consulta, modificación y baja. Cada pedido se hace a un comercio.' },
      { name: 'Orders', description: 'Pedidos de los clientes a los comercios, su estado y su comprobante de entrega.' },
      { name: 'Deliveries', description: 'Entregas de los pedidos, asignadas a repartidores, su estado y su comprobante.' },
      { name: 'Mocks', description: 'Herramientas de desarrollo para generar datos de prueba. No son funcionalidad de negocio y no están disponibles en producción.' },
      { name: 'Logger', description: 'Herramienta para validar el logger. No es funcionalidad de negocio y no está disponible en producción.' },
      { name: 'Health', description: 'Estado de la API (health check). Disponible en todos los entornos.' },
    ],
  },
  apis: ['./src/docs/**/*.yaml'],
};

export const swaggerSpecs = swaggerJSDoc(swaggerOptions);

export const getSwaggerSpecs = (nodeEnv) => {
  if (nodeEnv !== NODE_ENVIRONMENTS.PRODUCTION) {
    return swaggerSpecs;
  }

  return {
    ...swaggerSpecs,
    tags: swaggerSpecs.tags.filter(({ name }) => !INTERNAL_TAGS.includes(name)),
    paths: Object.fromEntries(
      Object.entries(swaggerSpecs.paths).filter(
        ([path]) => !INTERNAL_PATHS.some((internalPath) => path.startsWith(internalPath)),
      ),
    ),
  };
};
