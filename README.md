# ShipNow API

API REST para la gestión de logística y envíos. Permite administrar usuarios, comercios, pedidos y entregas, y está construida con Node.js, Express y MongoDB (Mongoose).

El proyecto está organizado en una arquitectura por capas (Controller → Service → Repository), valida su configuración de entorno al arrancar y maneja todos los errores en una capa común, con respuestas uniformes, y registra lo que ocurre con un logger centralizado (Winston). Todos los endpoints están documentados con Swagger (OpenAPI), con documentación interactiva en `/api/docs`. Cuenta con una suite de tests funcionales (Mocha, Chai y Supertest) que se ejecuta con `npm test`. También permite cargar archivos (documentos de usuario y comprobantes de pedidos y de entregas) con Multer, guardándolos en disco y dejando solo su metadata en la base. Los listados están paginados y la API está preparada para producción: tiene un health check, apaga las herramientas de desarrollo en ese entorno y se puede ejecutar en un contenedor Docker, como se explica en [Producción y Docker](#producción-y-docker).

## Tecnologías

* Node.js (ES Modules)
* Express 4
* MongoDB con Mongoose 8
* dotenv, para las variables de entorno
* cors, para habilitar peticiones desde otros orígenes (por ejemplo, un frontend en otro dominio o puerto)
* Winston, para el logging en consola y en archivos (con rotación por tamaño)
* swagger-jsdoc y swagger-ui-express, para documentar la API con OpenAPI y mostrarla con Swagger UI
* Multer, para recibir archivos (`multipart/form-data`) y guardarlos en disco
* nodemon, en desarrollo
* Mocha, Chai y supertest, para los tests funcionales (ver [Testing](#testing))
* Docker y Docker Compose, para ejecutar la API (y una base MongoDB) en contenedores

## Instalación y ejecución

Requiere Node.js y una base de datos MongoDB.

1. Clonar el repositorio e ingresar a la carpeta:

```bash
git clone https://github.com/MSantiagoCarrizo/Backend-3.git
cd Backend-3
```

2. Instalar las dependencias:

```bash
npm install
```

3. Crear el archivo `.env` a partir de la plantilla `.env.example`:

```bash
cp .env.example .env
```

4. Completar el `.env` con los valores propios:

```txt
PORT=8080
MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/<nombre-de-la-base>?retryWrites=true&w=majority
NODE_ENV=development
```

La plantilla también trae `LOG_LEVEL` y `CLIENT_URL`, que son opcionales (ver [Variables de entorno](#variables-de-entorno)).

5. Iniciar el servidor:

```bash
npm run dev
```

Con `npm start` se inicia sin nodemon.

6. Verificar que la API responde abriendo `http://localhost:8080/health`.

7. Abrir la documentación interactiva (Swagger) en `http://localhost:8080/api/docs`. Más detalles en [Documentación con Swagger](#documentación-con-swagger).

Para ejecutar la API en producción o dentro de un contenedor Docker, ver [Producción y Docker](#producción-y-docker).

## Variables de entorno

| Variable | Obligatoria | Descripción |
| --- | --- | --- |
| `PORT` | Sí | Puerto en el que corre el servidor. Un entero entre 1 y 65535 |
| `MONGODB_URI` | Sí | URI de conexión a MongoDB, incluyendo el nombre de la base de datos |
| `NODE_ENV` | Sí | Entorno de ejecución: `development`, `test` o `production`. Define qué endpoints internos están disponibles (ver [Producción y Docker](#producción-y-docker)), si los logs se muestran en la consola (solo en `development`) y, si no se define `LOG_LEVEL`, cuánto detalle se registra |
| `LOG_LEVEL` | No | Nivel mínimo que se registra en el archivo `combined` y, en desarrollo, en la consola: `fatal`, `error`, `warning`, `info`, `http` o `debug` (ver [Logging](#logging)). Si no se define, es `debug`, y `info` en producción |
| `CLIENT_URL` | No | Origen del frontend al que se le permiten las peticiones desde otro origen (CORS), por ejemplo `http://localhost:5173`. Si no se define, se permite cualquier origen |

Las variables se validan una sola vez, al iniciar la aplicación, en `src/config/index.js` (función `loadConfig`). Si falta una obligatoria o algún valor no es válido, la aplicación no arranca y muestra un error descriptivo. Estos son los mensajes posibles:

```txt
Falta configurar la variable de entorno: MONGODB_URI
NODE_ENV inválido: "prod". Valores permitidos: development, test, production
PORT inválido: "abc". Tiene que ser un número entre 1 y 65535
LOG_LEVEL inválido: "verbose". Valores permitidos: fatal, error, warning, info, http, debug
CLIENT_URL inválida: "localhost:5173". Tiene que ser una URL http o https, por ejemplo http://localhost:5173
```

Un valor vacío (por ejemplo `LOG_LEVEL=`) cuenta como no definido. De `CLIENT_URL` se guarda solo el origen: `http://localhost:5173/` y `http://localhost:5173/panel` quedan como `http://localhost:5173`.

Los archivos con valores reales (`.env`, `.env.test` y `.env.production`) no se suben al repositorio. Sus plantillas (`.env.example`, `.env.test.example` y `.env.production.example`) sí se suben, sin credenciales. Las variables definidas en el sistema tienen prioridad sobre las del `.env`: con `NODE_ENV=production npm start` (en Git Bash) la aplicación corre en producción aunque el `.env` diga `development`. El resto del código lee la configuración importando el objeto `config` y nunca accede a `process.env` directamente. Los tests no usan este `.env`: tienen el suyo, `.env.test` (ver [Testing](#testing)).

## Arquitectura

Cada petición recorre las capas en este orden, y cada capa solo conoce a la siguiente:

```txt
Request → Router → Controller → Service → Repository → Model → MongoDB
```

### Estructura de carpetas

```txt
.
├── .dockerignore
├── .env.example
├── .env.production.example
├── .env.test.example
├── .gitignore
├── .mocharc.json
├── Dockerfile
├── docker-compose.yml
├── README.md
├── package-lock.json
├── package.json
├── src/
│   ├── config/
│   │   ├── index.js              Carga y valida las variables de entorno
│   │   ├── db.js                 Conexión a MongoDB
│   │   └── logger.js             Logger central (Winston): niveles, formato, consola y archivos
│   ├── constants/
│   │   └── index.js              Roles, estados, prioridades, entornos, niveles de log y límites
│   ├── controllers/
│   │   ├── delivery.controller.js
│   │   ├── logger.controller.js  Endpoint de prueba del logger
│   │   ├── mocks.controller.js
│   │   ├── order.controller.js
│   │   ├── store.controller.js
│   │   └── user.controller.js
│   ├── docs/
│   │   ├── swagger.config.js     Configuración de Swagger: info, servidor local, tags y versión para producción
│   │   ├── schemas.yaml          Schemas y respuestas reutilizables
│   │   ├── users.yaml
│   │   ├── stores.yaml
│   │   ├── orders.yaml
│   │   ├── deliveries.yaml
│   │   ├── mocks.yaml
│   │   ├── logger.yaml
│   │   └── health.yaml
│   ├── middlewares/
│   │   ├── errorHandler.js       Middleware global: único lugar que responde los errores
│   │   ├── notFoundHandler.js    Convierte las rutas inexistentes en un error 404
│   │   ├── requestLogger.js      Registra cada petición HTTP (nivel http)
│   │   └── upload.middleware.js  Configuración central de Multer y errores de carga
│   ├── mocks/
│   │   ├── user.mock.js          Genera usuarios y repartidores de prueba
│   │   ├── order.mock.js         Genera pedidos de prueba
│   │   └── delivery.mock.js      Genera entregas de prueba
│   ├── models/
│   │   ├── delivery.model.js
│   │   ├── order.model.js
│   │   ├── store.model.js
│   │   └── user.model.js
│   ├── repositories/
│   │   ├── delivery.repository.js
│   │   ├── order.repository.js
│   │   ├── store.repository.js
│   │   └── user.repository.js
│   ├── routes/
│   │   ├── delivery.router.js
│   │   ├── logger.router.js      Ruta /loggerTest
│   │   ├── mocks.router.js
│   │   ├── orders.router.js
│   │   ├── stores.router.js
│   │   └── users.router.js
│   ├── services/
│   │   ├── delivery.service.js
│   │   ├── mocks.service.js
│   │   ├── order.service.js
│   │   ├── store.service.js
│   │   └── user.service.js
│   ├── utils/
│   │   ├── errorDictionary.js    Códigos de error, con su status y su mensaje
│   │   ├── apiResponse.js        createError y errorResponse
│   │   ├── pagination.js         Validación de page y limit, y armado de la respuesta paginada
│   │   └── files.js              Metadata de los archivos cargados y borrado de archivos
│   ├── app.js                    Crea la aplicación de Express (createApp) y monta las rutas
│   └── server.js                 Punto de entrada: conecta la base y levanta el servidor
├── tests/
│   ├── setup.js                  Entorno de testing: carga .env.test, conecta a la base de testing y la limpia
│   ├── helpers.js                Cliente HTTP (supertest), datos de prueba y verificaciones compartidas
│   ├── users.test.js             Usuarios
│   ├── orders.test.js            Pedidos, sus estados y el tracking
│   ├── deliveries.test.js        Entregas y sus estados
│   ├── stores.test.js            Alta, consulta, modificación y baja de comercios
│   ├── mocks.test.js             Mocks y generateData
│   ├── swagger.test.js           Ruta de Swagger y coherencia con la documentación
│   ├── logging.test.js           Logs de errores, eventos, peticiones, /loggerTest y destinos por entorno
│   ├── errors.test.js            Ruta inexistente, error 11000, body demasiado grande y error inesperado
│   ├── uploads.test.js           Carga de archivos: documentos de usuario y comprobantes de pedidos y entregas
│   ├── pagination.test.js        Paginación de los cuatro listados
│   ├── configuracion.test.js     Validación de las variables de entorno
│   ├── produccion.test.js        Entornos de producción y desarrollo, y CORS
│   └── entorno.test.js           Conexión a la base de testing, /health y limpieza
└── uploads/
    ├── documents/                Documentos de usuario. En Git solo está el .gitkeep
    │   └── .gitkeep
    └── proofs/                   Comprobantes de pedido. En Git solo está el .gitkeep
        └── .gitkeep
```

### Responsabilidad de cada capa

| Capa | Qué hace | Qué no hace |
| --- | --- | --- |
| Router | Conecta cada path con un método del Controller | No tiene lógica |
| Controller | Recibe `req`, llama al Service y responde los casos exitosos con el código de estado adecuado. Si algo falla, deriva el error con `next(error)` | No importa Mongoose ni los Repositories, no calcula nada y no responde errores |
| Service | Aplica la lógica de negocio: validaciones, existencia de recursos, cálculo del total, estado inicial. Cuando algo está mal, lanza un error con `createError` | No conoce `req`, `res` ni Mongoose |
| Repository | Es el único lugar que accede a Mongoose: consultas, proyecciones y `populate` | No tiene reglas de negocio |
| Model | Define el esquema de cada colección | No contiene lógica de la aplicación |
| Middleware de errores | Es el único lugar que arma las respuestas de error, siempre con la misma estructura | No contiene reglas de negocio |

### Por qué separé Service y Repository

Separé la lógica en dos capas porque cada una tiene una razón distinta para cambiar.

El Service decide qué se puede hacer. Por ejemplo, en `createOrder` valida que lleguen los datos obligatorios, comprueba que el usuario y el comercio existan, calcula el total y define el estado inicial con `ORDER_STATUS.CREATED`. Ahí también vive la regla "si el recurso no existe, es un error 404", que se expresa lanzando `createError(ERROR_CODES.ORDER_NOT_FOUND)`. No sabe nada de Express ni de Mongoose.

El Repository solo sabe cómo se buscan y se guardan los datos. Por ejemplo, oculta el password con `select('-password')`, resuelve el `populate` en Orders y usa `{ new: true, runValidators: true }` al actualizar. No tiene reglas de negocio.

Con esta separación, si cambia una regla, como el cálculo del total, se toca solo el Service. Si cambia la forma de acceder a los datos, por ejemplo otra base o una capa de caché, se toca solo el Repository y ni el Service ni el Controller se enteran. Además, como el Service no depende de Express ni de Mongoose, su lógica se puede probar sin levantar un servidor ni una base de datos. Como el flujo siempre es el mismo (Controller llama a Service, y Service llama a Repository), también es más fácil entender por dónde pasa cada dato entre las capas.

## Constantes del dominio

Los valores fijos del negocio están centralizados en `src/constants/index.js` como objetos congelados con `Object.freeze` (más tres límites numéricos, `MOCK_MAX_QUANTITY`, `MAX_FILE_SIZE` y `MAX_JSON_SIZE`). Los modelos y los services los usan en lugar de escribir strings sueltos.

| Constante | Valores |
| --- | --- |
| `USER_ROLES` | `admin`, `customer`, `store`, `driver` |
| `ORDER_STATUS` | `created`, `assigned`, `picked_up`, `in_transit`, `delivered`, `cancelled` |
| `DELIVERY_PRIORITY` | `low`, `normal`, `high` |
| `DELIVERY_STATUS` | `assigned`, `in_transit`, `delivered`, `cancelled` |
| `MOCK_MAX_QUANTITY` | `1000`: cantidad máxima de cada tipo de dato que pueden generar los mocks |
| `DOCUMENT_TYPES` | `user_document`, `driver_license`, `delivery_proof` |
| `USER_DOCUMENT_TYPES` | `user_document`, `driver_license`: los tipos que se pueden cargar en un usuario |
| `UPLOAD_FOLDERS` | `uploads/documents` (documentos de usuario) y `uploads/proofs` (comprobantes de pedidos y de entregas) |
| `ALLOWED_FILE_TYPES` | Tipos de archivo permitidos, con la extensión con la que se guardan: `application/pdf` (`.pdf`), `image/jpeg` (`.jpg`), `image/png` (`.png`) y `image/webp` (`.webp`) |
| `MAX_FILE_SIZE` | `5 * 1024 * 1024`: tamaño máximo de un archivo, en bytes (5 MB) |
| `MAX_JSON_SIZE` | `100 * 1024`: tamaño máximo del body JSON de una petición, en bytes (100 KB) |
| `NODE_ENVIRONMENTS` | `development`, `test`, `production` |
| `LOG_LEVELS` | `fatal`, `error`, `warning`, `info`, `http`, `debug`, con su número en Winston (0 a 5) |
| `PAGINATION` | `DEFAULT_PAGE` (1), `DEFAULT_LIMIT` (10) y `MAX_LIMIT` (100) |

## Modelo de datos

### User

| Campo | Tipo | Detalle |
| --- | --- | --- |
| `firstName`, `lastName` | String | Obligatorios |
| `email` | String | Obligatorio y único |
| `password` | String | Obligatorio |
| `role` | String | Uno de `USER_ROLES`, por defecto `customer` |
| `documents` | Array | Metadata de los documentos cargados. Por defecto vacío |

### Store

| Campo | Tipo | Detalle |
| --- | --- | --- |
| `name`, `address` | String | Obligatorios |
| `owner` | ObjectId | Referencia a un User, obligatorio |
| `isActive` | Boolean | Por defecto `true` |

### Order

| Campo | Tipo | Detalle |
| --- | --- | --- |
| `customer` | ObjectId | Referencia a un User, obligatorio |
| `store` | ObjectId | Referencia a un Store, obligatorio |
| `items` | Array | Cada ítem tiene `name`, `quantity` y `price` |
| `deliveryAddress` | String | Obligatorio |
| `total` | Number | Calculado por el Service |
| `status` | String | Uno de `ORDER_STATUS`, por defecto `created` |
| `priority` | String | Uno de `DELIVERY_PRIORITY`, por defecto `normal` |
| `proof` | Object | Metadata del comprobante de entrega. Por defecto `null` |

### Delivery

| Campo | Tipo | Detalle |
| --- | --- | --- |
| `order` | ObjectId | Referencia a un Order, obligatorio |
| `driver` | ObjectId | Referencia a un User con rol `driver`, obligatorio |
| `status` | String | Uno de `DELIVERY_STATUS`, por defecto `assigned` |
| `priority` | String | Uno de `DELIVERY_PRIORITY`, por defecto `normal` |
| `notes` | String | Opcional |
| `proof` | Object | Metadata del comprobante de la entrega. Por defecto `null` |

Todos los modelos incluyen `createdAt` y `updatedAt`.

## Endpoints

La URL base en local es `http://localhost:8080`. Los endpoints se pueden probar con Thunder Client, Postman o herramientas similares. Todos están documentados también en Swagger, desde donde se pueden probar (ver [Documentación con Swagger](#documentación-con-swagger)). Los tres que cargan archivos (`POST /api/users/:uid/documents`, `POST /api/orders/:oid/proof` y `POST /api/deliveries/:did/proof`) usan `multipart/form-data` y se explican en [Carga de archivos](#carga-de-archivos).

### General

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/health` | Verifica que la API está funcionando. Informa el entorno, el tiempo activo y la hora |
| GET | `/loggerTest` | Genera un log de cada nivel para probar el logger (está en la raíz, fuera de `/api`; ver [Logging](#logging)). No está disponible en producción |
| GET | `/api/docs` | Documentación interactiva de la API con Swagger (ver [Documentación con Swagger](#documentación-con-swagger)) |

### Paginación

Los listados (`GET /api/users`, `GET /api/stores`, `GET /api/orders` y `GET /api/deliveries`) devuelven los resultados de a una página, para que una respuesta nunca traiga toda la colección. Se controla con dos parámetros de query, los dos opcionales:

| Parámetro | Por defecto | Detalle |
| --- | --- | --- |
| `page` | `1` | Número de página. Un entero desde 1 |
| `limit` | `10` | Cantidad de elementos por página. Un entero entre 1 y 100 |

Por ejemplo, `GET /api/users?page=2&limit=5` responde con esta estructura:

```txt
{
  "status": "success",
  "payload": [ ...los usuarios de la página 2 ],
  "page": 2,
  "limit": 5,
  "total": 12,
  "totalPages": 3
}
```

| Campo | Qué contiene |
| --- | --- |
| `payload` | Los elementos de la página, hasta `limit` |
| `page` | La página devuelta |
| `limit` | La cantidad de elementos por página |
| `total` | La cantidad total de elementos de la colección |
| `totalPages` | La cantidad de páginas: `total` dividido `limit`, redondeado hacia arriba. Es `0` si no hay elementos |

* Los elementos salen por orden de creación (por `_id`), siempre el mismo. Por eso, al recorrer las páginas, cada elemento aparece una sola vez.
* Una página más allá de la última responde `200` con `payload` vacío y el `total` real.
* Si `page` o `limit` no son enteros positivos, o `limit` supera 100, la respuesta es `400` con el error `INVALID_PAGINATION`.

`src/utils/pagination.js` tiene `parsePagination`, que valida los parámetros y calcula cuántos elementos saltar, y `buildPage`, que arma la respuesta. El Service llama a las dos y el Repository hace la consulta con `sort`, `skip` y `limit`, y cuenta el total con `countDocuments`.

### Users

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/users` | Lista los usuarios, paginados |
| GET | `/api/users/:uid` | Obtiene un usuario |
| POST | `/api/users` | Crea un usuario |
| PUT | `/api/users/:uid` | Actualiza un usuario |
| DELETE | `/api/users/:uid` | Elimina un usuario |
| POST | `/api/users/:uid/documents` | Carga un documento del usuario |

Ninguna respuesta de usuarios incluye el campo `password`.

Ejemplo de body para crear un usuario:

```json
{
  "firstName": "Ana",
  "lastName": "Gómez",
  "email": "ana@test.com",
  "password": "123456"
}
```

### Stores

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/stores` | Lista los comercios, paginados |
| GET | `/api/stores/:sid` | Obtiene un comercio |
| POST | `/api/stores` | Crea un comercio |
| PUT | `/api/stores/:sid` | Actualiza un comercio |
| DELETE | `/api/stores/:sid` | Elimina un comercio |

Ejemplo de body para crear un comercio:

```json
{
  "name": "Kiosco Centro",
  "address": "Av. Siempre Viva 742",
  "owner": "ID_DEL_USUARIO"
}
```

### Orders

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/orders` | Lista los pedidos, paginados, con el cliente (sin password) y el comercio |
| GET | `/api/orders/:oid` | Obtiene un pedido |
| GET | `/api/orders/:oid/tracking` | Seguimiento del pedido: su estado y el de su entrega más reciente |
| POST | `/api/orders` | Crea un pedido |
| PUT | `/api/orders/:oid/status` | Actualiza el estado de un pedido |
| DELETE | `/api/orders/:oid` | Elimina un pedido |
| POST | `/api/orders/:oid/proof` | Carga el comprobante de entrega del pedido |

Al crear un pedido, el Service:

* exige `customer`, `store`, `items` y `deliveryAddress`, y que `items` tenga al menos un producto;
* comprueba que el usuario y el comercio existan;
* calcula el `total` sumando `price × quantity` de cada ítem;
* asigna el estado inicial `created` y la prioridad `normal` si no se envía otra.

Ejemplo de body para crear un pedido (la prioridad es opcional):

```json
{
  "customer": "ID_DEL_USUARIO",
  "store": "ID_DEL_COMERCIO",
  "deliveryAddress": "Calle 456",
  "priority": "high",
  "items": [
    { "name": "Caja mediana", "quantity": 2, "price": 1500 },
    { "name": "Sobre chico", "quantity": 1, "price": 800 }
  ]
}
```

Ejemplo de body para actualizar el estado:

```json
{
  "status": "in_transit"
}
```

Al actualizar el estado, el Service comprueba que sea uno de `ORDER_STATUS`; si no, responde con el error `INVALID_ORDER_STATUS`.

#### Tracking

`GET /api/orders/:oid/tracking` sirve para seguir un envío: devuelve el estado del pedido y el de su entrega más reciente, con el nombre del repartidor. Si el pedido todavía no tiene una entrega, `delivery` es `null`. No incluye datos personales del cliente ni del repartidor, salvo su nombre.

```json
{
  "status": "success",
  "payload": {
    "order": {
      "_id": "665f4d0a8f9a1b001234abcd",
      "status": "in_transit",
      "priority": "normal",
      "deliveryAddress": "Calle 456",
      "createdAt": "2026-12-17T13:00:00.000Z",
      "updatedAt": "2026-12-17T13:40:00.000Z"
    },
    "delivery": {
      "_id": "665f4d0a8f9a1b001234abc9",
      "status": "in_transit",
      "priority": "normal",
      "notes": null,
      "driver": { "_id": "665f4d0a8f9a1b001234abc7", "firstName": "Maria", "lastName": "López" },
      "createdAt": "2026-12-17T13:10:00.000Z",
      "updatedAt": "2026-12-17T13:40:00.000Z"
    }
  }
}
```

El Service busca el pedido (si no existe, `ORDER_NOT_FOUND`) y le pide al Repository de entregas la más reciente de ese pedido.

### Deliveries

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/deliveries` | Lista las entregas, paginadas, con el pedido y el repartidor (sin password) |
| GET | `/api/deliveries/:did` | Obtiene una entrega |
| POST | `/api/deliveries` | Crea una entrega |
| PUT | `/api/deliveries/:did/status` | Actualiza el estado de una entrega |
| POST | `/api/deliveries/:did/proof` | Carga el comprobante de la entrega |
| DELETE | `/api/deliveries/:did` | Elimina una entrega |

Al crear una entrega, el Service:

* exige `order` y `driver`;
* comprueba que el pedido exista;
* comprueba que el usuario indicado como `driver` exista y tenga `role: "driver"`;
* asigna el estado inicial `assigned` y la prioridad `normal` si no se envía otra.

Ejemplo de body para crear una entrega (`notes` es opcional):

```json
{
  "order": "ID_DEL_PEDIDO",
  "driver": "ID_DEL_REPARTIDOR",
  "notes": "Entregar en portería"
}
```

Al actualizar el estado de una entrega, el Service comprueba que sea uno de `DELIVERY_STATUS`; si no, responde con el error `INVALID_DELIVERY_STATUS`. Por ejemplo, `picked_up` es válido para un pedido, pero no para una entrega.

### Mocking

Endpoints para generar datos de prueba durante el desarrollo, sin afectar el flujo normal de la API. Están pensados para completar la base rápido al testear, no para usarse desde una aplicación real, y no están disponibles en producción (responden `ROUTE_NOT_FOUND`).

| Método | Ruta | Descripción |
| --- | --- | --- |
| GET | `/api/mocks/mockingusers?qty=N` | Genera usuarios falsos de ejemplo, sin guardarlos en la base |
| GET | `/api/mocks/mockingorders?qty=N` | Genera pedidos falsos de ejemplo, sin guardarlos en la base |
| POST | `/api/mocks/generateData` | Genera e inserta datos de prueba reales en la base |

`qty` es opcional en los dos `GET`; si no se envía, se usa 10 por defecto. Si se envía, tiene que ser un entero entre 1 y 1000. En caso contrario la API responde con un error (ver [Manejo de errores](#manejo-de-errores)).

`POST /api/mocks/generateData` recibe en el body cuántos registros generar de cada tipo:

```json
{
  "users": 5,
  "drivers": 2,
  "orders": 5,
  "deliveries": 5
}
```

Cada campo es opcional y por defecto es `0`. Si se envía, tiene que ser un entero entre 0 y 1000, y al menos uno tiene que ser mayor que 0. El orden importa: para generar `orders` hace falta pedir `users` en la misma solicitud (los pedidos quedan asociados a esos usuarios recién creados), y además tiene que existir al menos un `Store` ya cargado en la base (los comercios no se generan automáticamente). Para generar `deliveries` hace falta pedir `orders` y `drivers` en la misma solicitud. Si falta alguno de estos requisitos, la API responde con un error 400 que indica qué falta. Las cantidades se validan todas antes de insertar, así que una cantidad inválida no deja datos a medio crear. Si MongoDB falla durante la carga, la API responde con un error 500 controlado (`MOCK_GENERATION_ERROR`).

Respuesta esperada:

```json
{
  "status": "success",
  "payload": {
    "users": 5,
    "drivers": 2,
    "orders": 5,
    "deliveries": 5
  }
}
```

## Carga de archivos

La API recibe archivos con [Multer](https://github.com/expressjs/multer), un middleware que lee las peticiones `multipart/form-data`. Los archivos se guardan en disco, dentro de `uploads/`, y en MongoDB queda **solo la metadata** (nombre original, nombre generado, ruta, tipo, tamaño, tipo de documento y fecha). El contenido del archivo nunca se guarda en la base.

### Endpoints

| Método | Ruta | Campos del form-data | Qué hace |
| --- | --- | --- | --- |
| POST | `/api/users/:uid/documents` | `document` (archivo, obligatorio) y `type` (texto, opcional) | Guarda un documento del usuario y agrega su metadata a `documents` |
| POST | `/api/orders/:oid/proof` | `proof` (archivo, obligatorio) | Guarda el comprobante de entrega del pedido y deja su metadata en `proof` |
| POST | `/api/deliveries/:did/proof` | `proof` (archivo, obligatorio) | Guarda el comprobante de la entrega (por ejemplo, la foto o la firma de quien recibió) y deja su metadata en `proof` |

`POST /api/users/:uid/documents` responde `201` con el usuario (sin `password`) y todos sus documentos. `POST /api/orders/:oid/proof` y `POST /api/deliveries/:did/proof` responden `200` con el pedido o la entrega actualizados, sin cambiarles el estado. Si ya tenían un comprobante, el nuevo lo reemplaza y el archivo anterior se elimina del disco.

### Reglas de los archivos

* **Formatos permitidos:** PDF, JPG, PNG y WEBP (`ALLOWED_FILE_TYPES`). Se validan por el tipo que declara el cliente, no por el contenido del archivo.
* **Tamaño máximo:** 5 MB (`MAX_FILE_SIZE`).
* **Nombre guardado:** lo genera el servidor, con la forma `<fecha en milisegundos>-<número al azar><extensión>`, por ejemplo `1763478092345-482910356.pdf`. La extensión sale del tipo permitido. Así no se pisan archivos ni se usa en el disco un nombre que eligió el cliente. El nombre original queda en la metadata.
* **Tipos de documento:** el campo `type` de `POST /api/users/:uid/documents` acepta estos valores:

| Tipo | Detalle |
| --- | --- |
| `user_document` | Documento general. Es el valor por defecto si no se envía `type` |
| `driver_license` | Licencia de conducir. Solo la puede cargar un usuario con `role: "driver"` |
| `delivery_proof` | Lo asigna el servidor a los comprobantes de pedidos y de entregas. No se puede enviar como `type` de un documento de usuario |

### Metadata guardada

Cada documento de `User.documents`, el `Order.proof` y el `Delivery.proof` tienen estos campos:

| Campo | Detalle | Ejemplo |
| --- | --- | --- |
| `originalName` | Nombre original del archivo | `dni-frente.pdf` |
| `fileName` | Nombre generado por el servidor | `1763478092345-482910356.pdf` |
| `path` | Ubicación en el servidor, siempre con `/` (también en Windows) | `uploads/documents/1763478092345-482910356.pdf` |
| `mimeType` | Tipo del archivo | `application/pdf` |
| `size` | Tamaño en bytes | `184320` |
| `type` | Tipo de documento | `user_document` |
| `uploadedAt` | Fecha de la carga | `2026-11-18T15:04:21.000Z` |

### Carpetas y Git

Cada tipo de archivo se guarda en su carpeta:

```txt
uploads/
├── documents/   Documentos de usuario
└── proofs/      Comprobantes de pedidos y de entregas
```

El repositorio incluye las dos carpetas vacías, cada una con un archivo `.gitkeep` (Git no guarda carpetas vacías), así la estructura se ve al clonar el proyecto. Todo lo demás que haya adentro está ignorado: los archivos cargados nunca se suben al repositorio. El `.gitignore` lo resuelve con tres líneas:

```txt
uploads/**
!uploads/**/
!uploads/**/.gitkeep
```

La primera ignora todo lo que hay dentro de `uploads/`, la segunda vuelve a permitir las carpetas (Git no puede incluir un archivo si su carpeta está ignorada) y la tercera permite solo los `.gitkeep`. Si alguna carpeta faltara, Multer la crea al arrancar la aplicación.

### Cómo está armado

* `src/middlewares/upload.middleware.js` concentra la configuración de Multer: dónde se guardan los archivos, cómo se nombran, qué tipos se aceptan y el tamaño máximo. Exporta un middleware por endpoint (`uploadDocument` y `uploadProof`) y los routers solo lo ponen antes del controller, sin configuración propia:

```js
router.post("/:uid/documents", uploadDocument, uploadUserDocument);
```

* Ese mismo middleware traduce los errores de Multer a códigos del proyecto (`FILE_TOO_LARGE`, `INVALID_FILE_FIELD`, `UPLOAD_ERROR`). Los errores de carga salen por el `errorHandler`, con la misma estructura que el resto de la API (ver [Manejo de errores](#manejo-de-errores)).
* `src/utils/files.js` arma la metadata (`buildFileData`) y borra archivos (`removeFile`).
* El Service valida lo que depende de los datos (que el archivo exista, el tipo de documento, que el usuario, el pedido o la entrega existan y la regla de la licencia) y guarda la metadata. El Repository es el único que usa Mongoose: `addDocument` agrega el documento al usuario y `updateProof` guarda el comprobante del pedido o de la entrega (cada Repository tiene el suyo). El endpoint de entregas usa el mismo middleware `uploadProof` que el de pedidos.

### Archivos sueltos

Multer guarda el archivo antes de que el Service valide el resto. Si algo falla después (por ejemplo, el usuario o la entrega no existen, o el `type` no es válido), el Service borra el archivo recién guardado y lanza el error, así que los errores no dejan archivos sueltos en `uploads/`. Los errores del propio Multer (tipo no permitido, archivo demasiado grande) no llegan a dejar nada en el disco.

Al eliminar un usuario, se borran también sus documentos de `uploads/documents`, y al eliminar un pedido o una entrega, su comprobante de `uploads/proofs`. Si el archivo ya no está en el disco, la eliminación igual se completa y se registra un `warning`.

### Cómo probar la carga

Con Thunder Client o una herramienta similar:

1. Crear un usuario (o un pedido, o una entrega) y copiar su `_id`.
2. Hacer `POST http://localhost:8080/api/users/<id>/documents`, `POST http://localhost:8080/api/orders/<id>/proof` o `POST http://localhost:8080/api/deliveries/<id>/proof`.
3. En **Body** elegir **Form**. En **Files** escribir el nombre del campo (`document` o `proof`) y elegir el archivo. El `type`, si se envía, va en **Form Fields**. No hay que agregar el header `Content-Type`: la herramienta lo arma sola.
4. La respuesta es `201` o `200`, con la metadata, y el archivo aparece en `uploads/documents` o `uploads/proofs` con su nombre generado.

Los casos de error están en la tabla de [Cómo probar los casos inválidos](#cómo-probar-los-casos-inválidos). Desde Swagger, cada endpoint de carga muestra un selector de archivo (ver [Cómo probar los endpoints desde Swagger](#cómo-probar-los-endpoints-desde-swagger)).

## Manejo de errores

Todos los errores de la API se resuelven en una capa común. Ningún Router, Controller ni Service arma una respuesta de error a mano: cada capa hace una sola cosa y el cliente siempre recibe la misma estructura.

### Estructura de la respuesta

Las respuestas exitosas tienen esta forma:

```json
{
  "status": "success",
  "payload": {}
}
```

Todas las respuestas de error tienen esta otra:

```json
{
  "status": "error",
  "message": "Usuario no encontrado",
  "code": "USER_NOT_FOUND"
}
```

| Campo | Qué contiene |
| --- | --- |
| `status` | Siempre `"error"` |
| `message` | Un texto corto y legible |
| `code` | Un identificador estable del error, para que quien consume la API pueda reaccionar sin depender del texto |

El código HTTP de la respuesta (400, 404, 409, 413 o 500) también sale del diccionario de errores, junto con el mensaje.

### Cómo funciona

```txt
Service lanza el error → Controller lo deriva con next(error) → errorHandler arma la respuesta
```

* **Diccionario de errores** (`src/utils/errorDictionary.js`): define los códigos (`ERROR_CODES`) y asocia a cada uno su `statusCode` y su `message` (`ERROR_DICTIONARY`). Es el único lugar donde se escribe un mensaje de error.
* **Errores de dominio** (`createError`, en `src/utils/apiResponse.js`): crea un error a partir de un código, por ejemplo `throw createError(ERROR_CODES.USER_NOT_FOUND)`. Los Services los lanzan apenas detectan el problema.
* **Controllers**: en el `catch` solo hacen `next(error)`. No responden errores.
* **Middleware global** (`src/middlewares/errorHandler.js`): es el único lugar que responde errores, a través de `errorResponse`. Se registra al final de `app.js`, después de todas las rutas y del `notFoundHandler` (`src/middlewares/notFoundHandler.js`), que convierte las rutas inexistentes en un `ROUTE_NOT_FOUND`.

El `errorHandler` también traduce los errores que no son nuestros, para que respondan con la misma estructura:

| Error original | Se convierte en |
| --- | --- |
| ID de Mongo con formato incorrecto (`CastError`) | `INVALID_ID` |
| Mongoose rechaza un dato (`ValidationError`) | `VALIDATION_ERROR` |
| Valor repetido en un campo único (error `11000` de Mongo) | `EMAIL_ALREADY_EXISTS` si el campo repetido es `email`, `DUPLICATE_KEY` si es cualquier otro |
| JSON mal formado en el body | `INVALID_JSON` |
| Body JSON de más de 100 KB (`entity.too.large`, de `express.json`) | `PAYLOAD_TOO_LARGE` |
| Cualquier error inesperado | `INTERNAL_SERVER_ERROR` |

Los errores inesperados se registran completos en el log (ver [Logging](#logging)), pero al cliente solo le llega el mensaje genérico, para no exponer detalles internos.

Para saber qué campo se repitió, el `errorHandler` lee `error.keyPattern` y lo busca en `DUPLICATE_KEY_CODES`. Hoy el único campo `unique` es `email`; si se agrega otro, se suma a ese objeto con su propio código.

### Códigos de error

| Código | Status | Mensaje | Cuándo ocurre |
| --- | --- | --- | --- |
| `INTERNAL_SERVER_ERROR` | 500 | Error interno del servidor | Error inesperado: un bug, la base caída, etc. |
| `ROUTE_NOT_FOUND` | 404 | Ruta no encontrada | La ruta pedida no existe |
| `VALIDATION_ERROR` | 400 | Datos inválidos o faltantes | Faltan campos obligatorios, o Mongoose rechaza un dato (por ejemplo un `role` o una `priority` inexistente) |
| `INVALID_ID` | 400 | ID inválido | Un ID tiene un formato incorrecto |
| `INVALID_JSON` | 400 | JSON inválido | El body no es un JSON válido |
| `EMAIL_ALREADY_EXISTS` | 409 | El email ya está registrado | Se crea o actualiza un usuario con un email ya registrado |
| `DUPLICATE_KEY` | 409 | El registro ya existe | Se repite el valor de un campo único que no es el email |
| `USER_NOT_FOUND` | 404 | Usuario no encontrado | El usuario no existe |
| `STORE_NOT_FOUND` | 404 | Comercio no encontrado | El comercio no existe |
| `ORDER_NOT_FOUND` | 404 | Pedido no encontrado | El pedido no existe |
| `DELIVERY_NOT_FOUND` | 404 | Entrega no encontrada | La entrega no existe |
| `DRIVER_NOT_FOUND` | 404 | Repartidor no encontrado | El repartidor indicado en una entrega no existe |
| `ORDER_ITEMS_REQUIRED` | 400 | El pedido necesita productos | Un pedido se crea sin productos |
| `INVALID_ORDER_STATUS` | 400 | Estado de pedido inválido | El estado enviado no es uno de `ORDER_STATUS` |
| `INVALID_DELIVERY_STATUS` | 400 | Estado de entrega inválido | El estado enviado no es uno de `DELIVERY_STATUS` |
| `INVALID_DRIVER_ROLE` | 400 | El usuario no es repartidor | El usuario indicado como repartidor, o que carga una `driver_license`, no tiene `role: "driver"` |
| `INVALID_MOCK_AMOUNT` | 400 | Cantidad inválida | Una cantidad de los mocks no es un entero válido (texto, negativa, decimal o todas en 0) |
| `MOCK_AMOUNT_TOO_LARGE` | 400 | Cantidad máxima: 1000 | Una cantidad de los mocks supera el máximo de 1000 |
| `MOCK_USERS_REQUIRED` | 400 | Faltan usuarios para generar pedidos | Se piden `orders` sin pedir `users` en la misma solicitud |
| `NO_STORES_AVAILABLE` | 400 | No hay comercios registrados | Se piden `orders` pero no hay comercios en la base |
| `MOCK_DELIVERIES_REQUIRED` | 400 | Faltan pedidos y repartidores | Se piden `deliveries` sin pedir `orders` y `drivers` en la misma solicitud |
| `MOCK_GENERATION_ERROR` | 500 | Error al generar los datos | MongoDB falla al insertar los datos de prueba |
| `FILE_REQUIRED` | 400 | Archivo requerido | No se envía ningún archivo, o la petición no es `multipart/form-data` |
| `INVALID_FILE_TYPE` | 400 | Tipo de archivo no permitido | El archivo no es PDF, JPG, PNG ni WEBP |
| `FILE_TOO_LARGE` | 413 | El archivo supera el máximo de 5 MB | El archivo pesa más que `MAX_FILE_SIZE` |
| `INVALID_FILE_FIELD` | 400 | Campo de archivo inválido | El archivo no viene en el campo esperado (`document` o `proof`) o el campo no tiene nombre |
| `INVALID_DOCUMENT_TYPE` | 400 | Tipo de documento inválido | El `type` enviado no es `user_document` ni `driver_license` |
| `UPLOAD_ERROR` | 500 | Error al guardar el archivo | Multer no puede procesar o guardar el archivo, por ejemplo con un form-data cortado |
| `INVALID_PAGINATION` | 400 | Paginación inválida: page y limit deben ser enteros positivos y limit no puede superar 100 | `page` o `limit` no son enteros positivos, o `limit` supera 100 |
| `PAYLOAD_TOO_LARGE` | 413 | El body JSON supera el máximo de 100 KB | El body JSON pesa más que `MAX_JSON_SIZE`. Los archivos tienen su propio límite (`FILE_TOO_LARGE`) |

### Códigos de estado HTTP

| Código | Cuándo se usa |
| --- | --- |
| 200 | Consulta, actualización o eliminación exitosa |
| 201 | Recurso creado |
| 400 | Datos inválidos, faltan campos obligatorios, el ID tiene un formato incorrecto, los parámetros de paginación no son válidos, una cantidad de los mocks no es válida o el archivo cargado no es válido (falta, tipo no permitido o campo incorrecto) |
| 404 | El recurso solicitado no existe, o la ruta no existe |
| 409 | El email ya está registrado, o se repite el valor de otro campo único |
| 413 | El archivo cargado o el body JSON superan su tamaño máximo |
| 500 | Error inesperado, falla de MongoDB al generar datos de prueba o falla al guardar un archivo |

### Cómo probar los casos inválidos

Con Thunder Client, Postman o una herramienta similar. Para probar un recurso que no existe se puede usar un ID válido que no esté en la base, por ejemplo `64b000000000000000000000`. Cada caso responde con el status, el `code` y el `message` de las tablas anteriores.

| Request | Resultado esperado |
| --- | --- |
| `GET /api/nada` | `404`, `ROUTE_NOT_FOUND` |
| `POST /api/users` con el body `{"firstName": ` (JSON cortado) | `400`, `INVALID_JSON` |
| `GET /api/users/abc` | `400`, `INVALID_ID` |
| `GET /api/users/64b000000000000000000000` | `404`, `USER_NOT_FOUND` |
| `POST /api/users` con el body `{}` | `400`, `VALIDATION_ERROR` |
| `POST /api/users` con un email que ya existe | `409`, `EMAIL_ALREADY_EXISTS` |
| `GET /api/stores/64b000000000000000000000` | `404`, `STORE_NOT_FOUND` |
| `PUT /api/orders/:oid/status` con `{ "status": "volando" }` | `400`, `INVALID_ORDER_STATUS` |
| `POST /api/orders` con `"items": []` | `400`, `ORDER_ITEMS_REQUIRED` |
| `POST /api/orders` con un `customer` que no existe | `404`, `USER_NOT_FOUND` |
| `PUT /api/deliveries/:did/status` con `{ "status": "picked_up" }` | `400`, `INVALID_DELIVERY_STATUS` |
| `POST /api/deliveries` con un `driver` que no existe | `404`, `DRIVER_NOT_FOUND` |
| `POST /api/deliveries` con un `driver` que no tiene `role: "driver"` | `400`, `INVALID_DRIVER_ROLE` |

Casos del módulo de mocks:

| Request | Resultado esperado |
| --- | --- |
| `GET /api/mocks/mockingusers?qty=abc` (también `-5`, `0` o `2.5`) | `400`, `INVALID_MOCK_AMOUNT` |
| `GET /api/mocks/mockingorders?qty=5000` | `400`, `MOCK_AMOUNT_TOO_LARGE` |
| `POST /api/mocks/generateData` con `{}` | `400`, `INVALID_MOCK_AMOUNT` |
| `POST /api/mocks/generateData` con `{ "users": -5 }` | `400`, `INVALID_MOCK_AMOUNT` |
| `POST /api/mocks/generateData` con `{ "orders": 3 }` | `400`, `MOCK_USERS_REQUIRED` |
| `POST /api/mocks/generateData` con `{ "deliveries": 2 }` | `400`, `MOCK_DELIVERIES_REQUIRED` |
| `POST /api/mocks/generateData` con `{ "users": 2, "orders": 3 }`, sin comercios en la base | `400`, `NO_STORES_AVAILABLE` |

`MOCK_GENERATION_ERROR` aparece si MongoDB falla durante la carga, por ejemplo si se pierde la conexión con la base mientras se llama a `generateData`.

Casos de la carga de archivos:

| Request | Resultado esperado |
| --- | --- |
| `POST /api/users/:uid/documents` sin archivo | `400`, `FILE_REQUIRED` |
| `POST /api/users/:uid/documents` con un `.txt` en el campo `document` | `400`, `INVALID_FILE_TYPE` |
| `POST /api/users/:uid/documents` con un archivo de más de 5 MB | `413`, `FILE_TOO_LARGE` |
| `POST /api/users/:uid/documents` con el archivo en un campo que no es `document` | `400`, `INVALID_FILE_FIELD` |
| `POST /api/users/:uid/documents` con `type` igual a `delivery_proof` | `400`, `INVALID_DOCUMENT_TYPE` |
| `POST /api/users/:uid/documents` con `type` igual a `driver_license` para un usuario que no es repartidor | `400`, `INVALID_DRIVER_ROLE` |
| `POST /api/users/:uid/documents` con un usuario que no existe | `404`, `USER_NOT_FOUND` |
| `POST /api/orders/:oid/proof` con un pedido que no existe | `404`, `ORDER_NOT_FOUND` |
| `POST /api/orders/:oid/proof` sin archivo, o con un tipo, un tamaño o un campo (`proof`) inválido | Los mismos errores de arriba |
| `POST /api/deliveries/:did/proof` con una entrega que no existe | `404`, `DELIVERY_NOT_FOUND` |
| `POST /api/deliveries/:did/proof` sin archivo, o con un tipo, un tamaño o un campo (`proof`) inválido | Los mismos errores de arriba |

Casos de la paginación:

| Request | Resultado esperado |
| --- | --- |
| `GET /api/users?page=0` (también `-1`, `1.5` o `abc`) | `400`, `INVALID_PAGINATION` |
| `GET /api/orders?limit=101` | `400`, `INVALID_PAGINATION` |
| `GET /api/stores?limit=abc` (también `0` o `-5`) | `400`, `INVALID_PAGINATION` |
| `GET /api/deliveries?page=1&page=2` (el parámetro repetido) | `400`, `INVALID_PAGINATION` |

Caso del tamaño del body:

| Request | Resultado esperado |
| --- | --- |
| `POST /api/users` (o cualquier endpoint que recibe JSON) con un body de más de 100 KB | `413`, `PAYLOAD_TOO_LARGE` |

Todos estos casos están automatizados en la suite de tests, como se explica en [Testing](#testing).

## Logging

La aplicación registra lo que ocurre con [Winston](https://github.com/winstonjs/winston), configurado en un único módulo: `src/config/logger.js`. Ningún archivo usa `console.log` ni `console.error`: todos importan ese logger.

### Niveles

Van del más grave al menos grave. Cada nivel incluye a los más graves que él: con el nivel `info` se muestran `info`, `warning`, `error` y `fatal`.

| Nivel | Cuándo se usa | Ejemplo |
| --- | --- | --- |
| `fatal` | Falla crítica: la aplicación no puede seguir | No se puede conectar a MongoDB al arrancar |
| `error` | Error inesperado del servidor (500) | Falla la base mientras se atiende una petición |
| `warning` | Error esperado o de negocio (400, 404, 409) | Ruta inexistente, pedido no encontrado, cantidad de mocks inválida |
| `info` | Eventos normales e importantes | Servidor iniciado, MongoDB conectado, pedido creado |
| `http` | Cada petición HTTP recibida | `GET /api/users 200 - 12ms` |
| `debug` | Detalle para desarrollar | Cantidades pedidas al generar datos de prueba |

En Winston el número más bajo es el más grave (`fatal` = 0, `debug` = 5). Por eso `logger.js` define los niveles en ese orden.

### Formato

Cada línea tiene fecha y hora, el nivel entre corchetes y el mensaje:

```txt
2026-11-04 23:30:12 [info] MongoDB conectado
2026-11-04 23:30:12 [warning] ROUTE_NOT_FOUND - Ruta no encontrada - GET /api/nada
2026-11-04 23:30:12 [http] GET /api/nada 404 - 3ms
```

En la consola el nivel se muestra con color; en los archivos, no.

### Qué se registra

| Evento | Nivel | Dónde |
| --- | --- | --- |
| Servidor iniciado y MongoDB conectado | `info` | `server.js`, `config/db.js` |
| No se pudo iniciar el servidor (por ejemplo, falla la conexión a MongoDB) | `fatal` | `server.js` |
| Cada petición: método, ruta, status y duración | `http` | `middlewares/requestLogger.js` |
| Errores esperados: ruta inexistente, recurso no encontrado, cantidad de mocks inválida, email repetido, archivo inválido, etc. | `warning` | `middlewares/errorHandler.js` |
| Archivo rechazado por su tipo (con el tipo y el nombre original) | `warning` | `middlewares/upload.middleware.js` |
| No se pudo borrar un archivo del disco | `warning` | `utils/files.js` |
| Error inesperado del servidor y falla al generar datos de prueba | `error` | `middlewares/errorHandler.js`, `services/mocks.service.js` |
| Pedido creado, entrega creada, documento cargado, comprobante asociado a un pedido y datos de prueba generados | `info` | `services` |
| Cantidades que se piden al generar datos de prueba | `debug` | `services/mocks.service.js` |

El `errorHandler` registra cada error con el formato `CÓDIGO - mensaje - MÉTODO ruta`. Los errores del servidor (500) incluyen además el detalle y el stack del error original, que nunca se envía al cliente. No se registra el body de las peticiones, para no guardar datos sensibles como contraseñas. La respuesta que recibe el cliente es la misma de siempre.

Si el servidor no puede iniciar, `server.js` registra el `fatal` y termina con `process.exitCode = 1` (y no con `process.exit(1)`), para que la línea alcance a escribirse en el archivo antes de que el proceso termine.

### Dónde se guardan los logs

* **Consola:** solo en desarrollo (`NODE_ENV=development`), desde el nivel configurado.
* **`logs/combined.log`:** toda la actividad, desde el nivel configurado.
* **`logs/error.log`:** **solo** `error` y `fatal`.

La carpeta `logs/` se crea sola al arrancar. En `test` no se escribe ningún archivo.

### Rotación de archivos

Los dos archivos usan el transporte `File` de Winston con rotación por tamaño: cuando uno llega a 5 MB, se renombra (`combined1.log`, `combined2.log`, etc.) y se empieza uno nuevo. Se conservan hasta 5 archivos de cada tipo y los más viejos se eliminan solos. El archivo sin número (`combined.log` o `error.log`) siempre tiene las líneas más recientes.

### Qué ignora Git

El `.gitignore` incluye:

```txt
logs
*.log
```

`logs` ignora la carpeta completa con todo lo que contiene, y `*.log` ignora cualquier archivo `.log` en cualquier lugar del proyecto. Los archivos de log los genera la aplicación y pueden contener detalles internos, así que no se suben al repositorio.

### Comportamiento según el entorno

El nivel mínimo sale de `LOG_LEVEL` y, si no está definida, de `NODE_ENV`: `debug` en desarrollo e `info` en producción. Las dos se leen a través de `config`. La consola se usa solo en desarrollo; en producción los logs van únicamente a los archivos.

| `NODE_ENV` | Consola | `combined.log` | `error.log` |
| --- | --- | --- | --- |
| `development` | Desde el nivel configurado (sin `LOG_LEVEL`, los seis niveles) | Desde el nivel configurado | `error` y `fatal` |
| `production` | Sin salida | Desde el nivel configurado (sin `LOG_LEVEL`, desde `info`: sin `debug` ni `http`) | `error` y `fatal` |
| `test` (lo define `tests/setup.js`) | Sin salida | No se escribe | No se escribe |

### Cómo probar el logger

`GET /loggerTest` genera un log de cada nivel y responde:

```json
{
  "status": "success",
  "message": "Logs generados correctamente"
}
```

1. Iniciar el servidor con `NODE_ENV=development` y hacer `GET http://localhost:8080/loggerTest`.
2. En la consola aparecen las seis líneas de prueba, de `debug` a `fatal`, más la línea `http` de la propia petición.
3. Se crean `logs/combined.log`, con las mismas líneas que la consola, y `logs/error.log`, con **solo** dos líneas: la de `error` y la de `fatal`.
4. Detener el servidor y volver a iniciarlo con `LOG_LEVEL=info` (en Git Bash: `LOG_LEVEL=info npm run dev`; o agregar `LOG_LEVEL=info` al `.env`). Con la misma petición, la consola y `combined` reciben solo `info`, `warning`, `error` y `fatal`, y el archivo de errores recibe las mismas dos líneas. Con `NODE_ENV=production` esta prueba no se puede hacer: `/loggerTest` no existe en ese entorno y responde `ROUTE_NOT_FOUND`.

Para ver un `fatal` real, poner una `MONGODB_URI` inválida en el `.env` e iniciar el servidor: registra el error, no arranca y termina con código de error.

## Documentación con Swagger

La API está documentada con OpenAPI 3.0 y se puede consultar y probar desde el navegador con Swagger UI.

**Ruta:** `http://localhost:8080/api/docs` (el puerto es el que se define en `PORT` del `.env`).

### Cómo acceder

1. Iniciar el servidor, como se explica en [Instalación y ejecución](#instalación-y-ejecución).
2. Abrir `http://localhost:8080/api/docs` en el navegador.

### Qué está documentado

La documentación está agrupada en siete tags, y cada uno tiene su archivo en `src/docs/`:

| Tag | Endpoints | Archivo |
| --- | --- | --- |
| Users | `/api/users`, `/api/users/{uid}`, `/api/users/{uid}/documents` | `users.yaml` |
| Stores | `/api/stores`, `/api/stores/{sid}` | `stores.yaml` |
| Orders | `/api/orders`, `/api/orders/{oid}`, `/api/orders/{oid}/tracking`, `/api/orders/{oid}/status`, `/api/orders/{oid}/proof` | `orders.yaml` |
| Deliveries | `/api/deliveries`, `/api/deliveries/{did}`, `/api/deliveries/{did}/status`, `/api/deliveries/{did}/proof` | `deliveries.yaml` |
| Mocks | `/api/mocks/mockingusers`, `/api/mocks/mockingorders`, `/api/mocks/generateData` | `mocks.yaml` |
| Logger | `/loggerTest` | `logger.yaml` |
| Health | `/health` | `health.yaml` |

`/loggerTest` es una herramienta de validación del logger, no una funcionalidad de negocio, y está en la raíz del servidor, fuera de `/api`. Los endpoints de Mocks son herramientas de desarrollo. `/health` también está en la raíz y es el único que no devuelve `payload`: su respuesta se describe en el schema `HealthResponse`. En producción Swagger sigue disponible, con Health incluido, pero sin los tags Mocks y Logger, porque esos endpoints no existen en ese entorno.

De cada endpoint se documenta el método y la ruta, una descripción, los parámetros (de ruta o de query), el body esperado, la respuesta exitosa y los errores posibles, con el `code` real de cada uno. Cuando un mismo status puede corresponder a varios errores, se elige cada uno en un desplegable. Por ejemplo, el 400 de `PUT /api/orders/{oid}/status` puede ser `INVALID_ORDER_STATUS`, `INVALID_ID` o `INVALID_JSON`. La API no tiene autenticación, por eso no hay respuestas 401 ni 403.

Los schemas reutilizables están en `src/docs/schemas.yaml`:

| Schema | Qué describe |
| --- | --- |
| `User`, `Order`, `OrderItem`, `Delivery` | Las entidades principales |
| `Store` | El comercio, que devuelven los endpoints de Stores y que aparece dentro de un pedido cuando se consulta con sus datos completos |
| `Document` | La metadata de un archivo cargado, que usan `User.documents`, `Order.proof` y `Delivery.proof` |
| `SuccessResponse` | La base de toda respuesta exitosa, `{ status: "success" }`, a la que cada endpoint le suma su `payload` |
| `PaginationResponse` | Los datos de paginación (`page`, `limit`, `total` y `totalPages`) que acompañan al `payload` de los listados |
| `Tracking` | El seguimiento de un pedido: su estado y el de su entrega más reciente |
| `HealthResponse` | La respuesta del health check: `status`, `message`, `environment`, `uptime` y `timestamp` |
| `ErrorResponse` | La respuesta de error, `{ status, message, code }`, con los códigos de [Manejo de errores](#manejo-de-errores) |

También define seis respuestas reutilizables: `InvalidId` (400, ID con formato inválido), `InvalidPagination` (400, `page` o `limit` inválidos), `InternalServerError` (500), `FileTooLarge` (413, archivo demasiado grande), `PayloadTooLarge` (413, body JSON de más de 100 KB, en todos los endpoints que reciben JSON) y `UploadServerError` (500 de los endpoints de carga: error inesperado o `UPLOAD_ERROR`), y dos parámetros reutilizables, `Page` y `Limit`, que usan los listados.

Los tres endpoints de carga se documentan como `multipart/form-data`: indican el campo del archivo (`document` o `proof`), el campo extra `type` y sus valores permitidos, el formato y el tamaño máximo, la respuesta exitosa y cada error posible.

### Cómo está armada

* `src/docs/swagger.config.js` tiene la configuración general: nombre, versión, descripción, servidor local (`http://localhost:` más el `PORT`) y los tags. Usa `swagger-jsdoc`, que arma la especificación a partir de los archivos `src/docs/**/*.yaml`. Esa ruta es relativa a la carpeta desde donde se inicia el servidor, por lo que hay que usar `npm run dev` o `npm start` desde la raíz del proyecto. Además, `getSwaggerSpecs(nodeEnv)` devuelve la misma especificación sin los paths ni los tags de Mocks y Logger cuando `NODE_ENV` es `production`.
* `src/app.js` monta Swagger UI en `/api/docs` con `swagger-ui-express`. La ruta va antes de `notFoundHandler`; si estuviera después, respondería `ROUTE_NOT_FOUND`.
* La configuración de Swagger está separada de las rutas y los controllers, así que no hay documentación mezclada con la lógica de la API.
* `tests/swagger.test.js` comprueba que `/api/docs` responde y que los endpoints y las respuestas documentadas coinciden con los que cubre la suite de tests (ver [Testing](#testing)).

### Cómo probar los endpoints desde Swagger

En cada endpoint, tocar **Try it out**, completar los datos y tocar **Execute**. Algunas aclaraciones:

* Los IDs de los ejemplos (como `665f4d0a8f9a1b001234abce`) pueden ser ficticios. Si un ID no existe en la base, hay que reemplazarlo por uno real, que se obtiene con los `GET` de cada módulo.
* Para crear un pedido hacen falta un usuario y un comercio existentes. El comercio se crea con `POST /api/stores`, usando como `owner` el ID de un usuario.
* Para crear una entrega hacen falta un pedido y un usuario con `role: "driver"`, que se puede crear con `POST /api/users` o con `generateData`.
* En los `GET` de Mocks, Swagger UI solo deja enviar `qty` si es un número entero, así que `abc` o `2.5` no se pueden probar desde ahí y se prueban con Thunder Client. En cambio `0`, `-5` y `5000` sí, y devuelven `INVALID_MOCK_AMOUNT` y `MOCK_AMOUNT_TOO_LARGE`.
* `POST /api/mocks/generateData` guarda datos de prueba en la base. Los `GET` de Mocks no guardan nada.
* En los endpoints de carga, Swagger UI muestra un selector de archivo en el campo `document` o `proof`: usar el botón para seleccionar el archivo (el texto depende del idioma del navegador; en español dice **Seleccionar archivo**), elegir un PDF, JPG, PNG o WEBP de hasta 5 MB y ejecutar. El archivo se guarda de verdad en `uploads/`.

## Testing

La API tiene tests funcionales (de integración): cada test hace una petición HTTP a la aplicación de Express, que trabaja con una base de datos de testing real, y verifica el status y el body de la respuesta. Se escribieron con Mocha, Chai y Supertest.

### Herramientas

| Herramienta | Para qué se usa |
| --- | --- |
| Mocha | Es el runner: organiza los tests en `describe` e `it`, ejecuta los hooks (`beforeEach`, etc.) y muestra el resultado |
| Chai | Aserciones con `expect`, por ejemplo `expect(res.status).to.equal(201)` |
| Supertest | Hace las peticiones HTTP a `app` sin levantar el servidor (por eso `app.js` y `server.js` están separados) |
| `mock` de `node:test` | Reemplaza temporalmente un método de un repository o del logger, para provocar un error `500` o comprobar qué se registra. Viene con Node, no se instala |

### Cómo ejecutar los tests

Requiere Node.js 20 o superior y una base de datos de testing (ver la sección siguiente).

1. Instalar las dependencias:

```bash
npm install
```

Hay que usar `npm install`, sin `--omit=dev`: Mocha, Chai y Supertest son dependencias de desarrollo.

2. Crear el archivo `.env.test` a partir de la plantilla `.env.test.example`:

```bash
cp .env.test.example .env.test
```

3. Completar `MONGODB_URI` en el `.env.test` con la URI de la base de testing.

4. Correr la suite:

```bash
npm test
```

Al terminar, el resumen tiene que mostrar todos los tests en `passing` y ninguno en `failing` (294 en esta versión). La suite se puede correr todas las veces que haga falta, una detrás de otra, sin limpiar nada a mano.

Para correr solo un recurso se filtra por el nombre de su `describe` (`Users`, `Orders`, `Deliveries`, `Stores`, `Mocks`, `Swagger`, `Paginación`, `Configuración`, `Entornos`, `CORS` o `Carga de archivos`):

```bash
npm test -- --grep "^Orders"
```

No sirve pasar la ruta de un archivo, porque `.mocharc.json` ya indica qué archivos correr (`tests/**/*.test.js`) y Mocha los suma. Ese archivo también define `tests/setup.js` como archivo de preparación y el tiempo máximo por test.

### Base de datos de testing y variables de entorno

**Los tests requieren una base de datos de testing.** La API guarda todo en MongoDB y los tests comprueban justamente eso (por ejemplo, que un usuario creado se pueda consultar después), así que no usan una base simulada. Tiene que ser una base distinta de la real, porque la suite borra el contenido de las colecciones. En MongoDB Atlas alcanza con usar otra base dentro del mismo cluster: se cambia el nombre en la URI (por ejemplo `shipnow-test` en lugar de la base real) y Atlas la crea sola al primer uso. Con MongoDB local sirve algo como `mongodb://localhost:27017/shipnow-test`.

El `.env.test` queda así:

```txt
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/shipnow-test?retryWrites=true&w=majority
NODE_ENV=test
```

| Variable | Descripción |
| --- | --- |
| `MONGODB_URI` | URI de la base de testing. El nombre de la base tiene que terminar en `test` |
| `PORT` | Los tests no levantan el servidor, así que el valor no importa, pero `config` exige que exista |
| `NODE_ENV` | `test`. `tests/setup.js` lo fuerza igual; con `test` el logger no imprime ni escribe archivos |

El `.env.test` tiene credenciales, así que está en el `.gitignore` y no se sube. `.env.test.example` es la plantilla sin valores y sí se sube.

`tests/setup.js` protege la base real:

* La URI siempre sale de `.env.test`, aunque exista un `.env` con la base real.
* Si falta el archivo o falta `MONGODB_URI`, la suite no corre y explica qué falta.
* Si el nombre de la base no termina en `test`, la suite no corre.

### Datos controlados y limpieza

* Cada archivo de `tests/` agrupa un recurso y tiene un `beforeEach` que vacía las colecciones (`clearDatabase`). Cada test arranca con la base vacía, así que no depende del estado previo ni del orden de ejecución.
* Los datos se crean dentro de cada test usando la propia API, con las funciones de `tests/helpers.js` (`createUser`, `createOrder`, `createDelivery`, etc.). No se cargan a mano en la base. Por ejemplo, para probar un pedido primero se crean un cliente y un comercio, y el pedido se arma con sus IDs. La excepción son los tests de paginación, que necesitan 25 elementos por listado y los insertan de una vez con los repositories (`insertMany`), en lugar de hacer cien peticiones.
* Antes de todos los tests (`beforeAll`) se conecta a la base, se crean los índices (como el índice único del email) y se vacía todo. Al terminar (`afterAll`) se vacía de nuevo y se desconecta. Por eso la base queda limpia y una segunda corrida seguida da el mismo resultado.
* La limpieza usa `deleteMany`, y no borrar la base entera, para no perder los índices.
* Los tests de carga arman los archivos en memoria (no hay archivos de prueba en el repositorio) y, después de cada test, borran de `uploads/` solo los archivos que ese test creó, así que no tocan lo que ya hubiera en esas carpetas.
* Los errores `500` y los casos que MongoDB no produce a pedido se simulan con `mock.method`. Para comprobar qué registra el logger, `tests/logging.test.js` reemplaza sus métodos por espías que anotan con qué mensaje fueron llamados. Después de cada test se restauran los métodos originales.
* Para comprobar adónde van los logs en cada entorno, `tests/logging.test.js` ejecuta el logger en un proceso aparte, dentro de una carpeta temporal que se borra al terminar, así que no deja archivos en `logs/`.

### Módulos cubiertos

| Archivo | Qué cubre |
| --- | --- |
| `tests/users.test.js` | `GET` y `POST /api/users`; `GET`, `PUT` y `DELETE /api/users/:uid` |
| `tests/orders.test.js` | `GET` y `POST /api/orders`; `GET` y `DELETE /api/orders/:oid`; `GET /api/orders/:oid/tracking`, con y sin entrega; `PUT /api/orders/:oid/status`, con los seis estados |
| `tests/deliveries.test.js` | `GET` y `POST /api/deliveries`; `GET` y `DELETE /api/deliveries/:did`; `PUT /api/deliveries/:did/status`, con los cuatro estados |
| `tests/mocks.test.js` | `GET /api/mocks/mockingusers`, `GET /api/mocks/mockingorders` y `POST /api/mocks/generateData`: estructura de los datos, cantidades válidas e inválidas y datos guardados en la base |
| `tests/logging.test.js` | `GET /loggerTest` y lo que registra el logger: errores según su tipo, eventos de pedido, entrega y `generateData`, y cada petición (`http`). También adónde va cada nivel según el entorno: consola, `combined` y `error` |
| `tests/swagger.test.js` | `GET /api/docs` y la coherencia entre los endpoints documentados y los que cubre la suite |
| `tests/uploads.test.js` | `POST /api/users/:uid/documents`, `POST /api/orders/:oid/proof` y `POST /api/deliveries/:did/proof`: carga exitosa, reemplazo del comprobante, cada error de validación, que no queden archivos sueltos, el borrado de los archivos al eliminar el usuario, el pedido o la entrega y lo que registra el logger |
| `tests/errors.test.js` | Ruta inexistente (`ROUTE_NOT_FOUND`), error `11000` de otros campos (`DUPLICATE_KEY`), body JSON de más de 100 KB en cada endpoint que recibe JSON (`PAYLOAD_TOO_LARGE`) y error inesperado (`INTERNAL_SERVER_ERROR`) |
| `tests/stores.test.js` | `GET` y `POST /api/stores`; `GET`, `PUT` y `DELETE /api/stores/:sid`: cada respuesta documentada en Swagger, incluidos los errores |
| `tests/pagination.test.js` | La paginación de los cuatro listados: valores por defecto, `page` y `limit`, el límite máximo, la última página, una página fuera de rango, el orden estable al recorrer todas las páginas, la colección vacía y los valores inválidos (`INVALID_PAGINATION`) |
| `tests/configuracion.test.js` | La validación de las variables de entorno (`loadConfig`): las obligatorias, `NODE_ENV`, `PORT`, `LOG_LEVEL` y `CLIENT_URL`, y que los mensajes de error no muestren la URI de la base |
| `tests/produccion.test.js` | Los entornos: en producción los mocks y `/loggerTest` responden `ROUTE_NOT_FOUND` y Swagger no los documenta; fuera de producción están disponibles. También cubre el CORS con y sin `CLIENT_URL` |
| `tests/entorno.test.js` | Conexión a la base de testing, `GET /health` (con el entorno, el uptime y la hora) y la limpieza de colecciones |

### Qué verifica cada test

* **Respuestas exitosas:** el status HTTP, `status: "success"` y la estructura del `payload`: las propiedades exactas de cada entidad, el formato de los IDs (24 caracteres hexadecimales) y de las fechas (ISO), los valores calculados (como el `total` de un pedido) y que nunca se devuelva el `password`. En los `GET` por ID se verifica además lo que trae `populate` (cliente, comercio, pedido o repartidor completos).
* **Errores esperados:** el status HTTP y que el body sea exactamente `{ status, message, code }`, con el mensaje del diccionario de errores. Cubre datos incompletos, IDs inválidos, JSON mal formado, recursos inexistentes, estados inválidos, paginación inválida, bodies demasiado grandes, cantidades inválidas de los mocks y rutas inexistentes.
* **Archivos:** que el archivo quede en `uploads/` con el nombre generado y la metadata correcta, que los errores no dejen archivos sueltos, que reemplazar un comprobante borre el anterior y que eliminar un usuario o un pedido borre sus archivos.
* **Configuración y entornos:** que la aplicación no arranque con variables faltantes o inválidas, que en producción los endpoints internos no existan, que los logs salgan por consola solo en desarrollo y que el CORS respete `CLIENT_URL`.
* **Coherencia con Swagger:** cada respuesta documentada en `src/docs/*.yaml` tiene su test (por ejemplo, un `404` documentado tiene un test que lo provoca y verifica su `code`). Además, `tests/swagger.test.js` compara la lista de endpoints y status documentados con una tabla de lo que cubre la suite: si se documenta algo nuevo y no se agrega su test, falla.

## Producción y Docker

La API se puede ejecutar en producción de dos maneras: directamente con Node.js o dentro de contenedores Docker (con Docker Compose, junto con su base MongoDB). En las dos la configuración llega por variables de entorno, y ningún valor secreto está en el repositorio ni en la imagen.

### Preparación para producción

* **Variables por entorno:** `NODE_ENV` define el entorno (`development`, `test` o `production`) y cada uno tiene su plantilla, sin valores:

| Plantilla (se sube al repositorio) | Archivo con valores reales (no se sube) | Para qué |
| --- | --- | --- |
| `.env.example` | `.env` | Desarrollo local |
| `.env.test.example` | `.env.test` | Tests (ver [Testing](#testing)) |
| `.env.production.example` | `.env.production` | Producción y Docker |

* **Mínimo para producción:** `PORT`, `MONGODB_URI` y `NODE_ENV=production`. `LOG_LEVEL` y `CLIENT_URL` son opcionales (ver [Variables de entorno](#variables-de-entorno)). Aparte de la base de datos, `CLIENT_URL` es la única URL externa que usa la API, y sirve para que solo el frontend indicado pueda hacer peticiones desde el navegador. La API no tiene autenticación, así que no hay variable de JWT.
* **Validación al iniciar:** si falta una variable obligatoria o tiene un valor inválido, la aplicación no arranca y explica qué falló, sin mostrar el valor de `MONGODB_URI`.
* **Logs:** en producción no hay salida por consola. La actividad va a `logs/combined.log` desde `info` (sin `debug` ni `http`), salvo que se defina `LOG_LEVEL`, y los errores graves van además a `logs/error.log`. Si la API no puede arrancar (por ejemplo, porque no se conecta a la base), el motivo queda registrado como `fatal` en `logs/error.log` (ver [Logging](#logging)).
* **Límites:** el body JSON de una petición acepta hasta 100 KB (`MAX_JSON_SIZE`; si se supera responde `413` con `PAYLOAD_TOO_LARGE`), cada archivo hasta 5 MB y cada página de un listado hasta 100 elementos. Así ninguna petición ni respuesta queda sin un tamaño máximo.
* **Secretos:** las credenciales viven solo en los archivos reales (`.env`, `.env.production`, `.env.test`), que están en el `.gitignore` y en el `.dockerignore`.

### Health check

`GET /health` sirve para comprobar que la API está viva, por ejemplo después de un despliegue. Está documentado en Swagger, en el tag Health:

```json
{
  "status": "success",
  "message": "API funcionando",
  "environment": "production",
  "uptime": 125,
  "timestamp": "2026-11-27T15:30:00.000Z"
}
```

| Campo | Qué contiene |
| --- | --- |
| `status` | `success` |
| `message` | `API funcionando` |
| `environment` | El `NODE_ENV` con el que corre la aplicación |
| `uptime` | Los segundos que lleva activo el proceso |
| `timestamp` | La hora del servidor, en formato ISO |

No incluye nada sensible: ni la URI de la base, ni otras variables de entorno, ni versiones. El servidor empieza a escuchar recién después de conectarse a la base de datos, así que si `/health` responde, esa conexión inicial se hizo. El endpoint no vuelve a consultar la base.

### Endpoints internos en producción

Criterio: los endpoints que existen solo para desarrollar y validar la API no se exponen en producción. La aplicación los monta únicamente cuando `NODE_ENV` no es `production`; en producción esas rutas no existen y responden `404` con `ROUTE_NOT_FOUND`.

| Endpoint | Desarrollo y test | Producción | Motivo |
| --- | --- | --- | --- |
| `GET /api/mocks/mockingusers` y `GET /api/mocks/mockingorders` | Disponibles | `404` | Generan datos falsos |
| `POST /api/mocks/generateData` | Disponible | `404` | Guarda datos falsos en la base real |
| `GET /loggerTest` | Disponible | `404` | Genera logs de prueba, incluidos `error` y `fatal`, que ensuciarían los archivos de log |
| `/api/docs` (Swagger) | Documentación completa | Disponible, sin los tags Mocks y Logger | No debe documentar endpoints que no existen |
| `GET /health` | Disponible | Disponible | Es el control de estado del despliegue |

### Ejecutar en producción sin Docker

```bash
npm ci --omit=dev
NODE_ENV=production npm start
```

`npm ci` instala las versiones exactas del `package-lock.json` y `--omit=dev` deja afuera las dependencias de desarrollo (nodemon, Mocha, Chai y Supertest). Para desarrollar y correr los tests hay que usar `npm install`, que sí las instala. Las variables salen del `.env` o del sistema; las del sistema tienen prioridad, por eso `NODE_ENV=production` alcanza aunque el `.env` diga `development` (la sintaxis es la de Git Bash o Linux).

### Docker

Requiere [Docker Desktop](https://www.docker.com/products/docker-desktop/) (en Windows, normalmente con WSL 2), que ya incluye Docker Compose, o Docker Engine con el plugin de Compose. Los comandos son los mismos en Git Bash, PowerShell y Linux.

#### Archivos

| Archivo | Qué hace |
| --- | --- |
| `Dockerfile` | La receta de la imagen |
| `.dockerignore` | Lista lo que no se copia a la imagen |
| `docker-compose.yml` | Levanta la API y MongoDB juntas, con un solo comando |

El `Dockerfile` tiene dos etapas (*multi-stage*) y parte de `node:22-alpine`, una imagen liviana con Node 22:

* **Etapa `deps`:** instala solo las dependencias de producción (`npm ci --omit=dev`). Copia primero `package*.json`, así Docker reutiliza esta capa mientras las dependencias no cambien.
* **Etapa final:** parte de una imagen limpia y copia solo `node_modules`, `package*.json` y `src`. No lleva la caché de npm ni nada de lo que se usó para instalar.
* Corre con el usuario `node`, sin permisos de administrador. Las carpetas `uploads` y `logs` se crean con ese usuario como dueño, para que la aplicación pueda escribir.
* Define `NODE_ENV=production` y `PORT=8080`, expone el puerto 8080 y arranca con `npm start`.
* Incluye un `HEALTHCHECK`: cada 30 segundos consulta `/health` y Docker marca el contenedor como `healthy` o `unhealthy`, lo que se ve con `docker ps`.

El `.dockerignore` deja afuera `node_modules`, todos los `.env*`, `logs`, `uploads`, `coverage`, `tests`, `.git` y los archivos de documentación y de Docker. Así la imagen no lleva credenciales ni archivos de la máquina de desarrollo.

#### Con Docker Compose (API y MongoDB)

Es la forma más simple de probar todo junto: un solo comando levanta la API y una base MongoDB local, sin cuenta de Atlas ni archivo de variables.

```bash
docker compose up --build
```

Con la versión antigua de Compose el comando es `docker-compose up --build`. La primera vez descarga la imagen de MongoDB y construye la de la API, así que tarda unos minutos.

Lo que hace `docker-compose.yml`:

| Servicio | Imagen | Puerto | Para qué |
| --- | --- | --- | --- |
| `mongo` | `mongo:7` | 27017, solo dentro de la red de Compose (no se publica en la máquina) | La base de datos |
| `api` | La del `Dockerfile` | 8080, publicado en la máquina | La API |

* **La API espera a la base:** `mongo` tiene un `healthcheck` que le hace un `ping` a MongoDB cada 10 segundos, y `api` tiene `depends_on` con `condition: service_healthy`. Compose arranca la API recién cuando MongoDB responde, así que no falla por iniciar antes que la base.
* **Variables:** Compose se las pasa a la API, sin archivo externo:

| Variable | Valor | Detalle |
| --- | --- | --- |
| `PORT` | `8080` | El puerto del contenedor |
| `NODE_ENV` | `production` | Entorno de producción |
| `MONGODB_URI` | `mongodb://mongo:27017/shipnow` | `mongo` es el nombre del servicio de MongoDB dentro de la red de Compose |
| `LOG_LEVEL` | `info` | Nivel de log |

* **Volúmenes:** `mongo-data` guarda la base, `uploads` los archivos cargados y `logs` los logs. Los datos sobreviven cuando se detienen los contenedores.
* **Sin usuario ni contraseña en MongoDB:** como el puerto 27017 no se publica, solo la API puede conectarse. Es práctico para evaluar el proyecto; para un despliegue real conviene una base con credenciales, como Atlas.
* Si el puerto 8080 de la máquina está ocupado, se cambia el primer número de `"8080:8080"` en `docker-compose.yml`.

Comandos útiles:

```bash
docker compose up --build -d   # en segundo plano
docker compose exec api tail -f logs/combined.log   # ver los logs de la API
docker compose down            # detiene y borra los contenedores, y conserva los datos
docker compose down -v         # además borra los volúmenes: la base, los uploads y los logs
```

Cuando la API está corriendo se prueba como se explica en [Probar que funciona](#probar-que-funciona).

#### Construir y ejecutar solo la imagen (con MongoDB Atlas)

Si en lugar de la base de Compose se quiere usar una base propia, por ejemplo Atlas, se construye y se ejecuta solo la imagen de la API, como se explica a continuación.

##### Construir la imagen

Desde la raíz del proyecto:

```bash
docker build -t shipnow-api .
```

##### Variables de entorno desde un archivo externo

Las variables no se guardan en la imagen: se pasan al ejecutar el contenedor desde un archivo. Crear `.env.production` a partir de la plantilla:

```bash
cp .env.production.example .env.production
```

Y completar `MONGODB_URI`:

```txt
PORT=8080
MONGODB_URI=mongodb+srv://<usuario>:<password>@<cluster>.mongodb.net/<nombre-de-la-base>?retryWrites=true&w=majority
NODE_ENV=production
LOG_LEVEL=info
CLIENT_URL=
```

* Los valores van **sin comillas**: Docker las toma como parte del valor y la URI queda inválida.
* Los valores del archivo tienen prioridad sobre los que la imagen define (`NODE_ENV` y `PORT`).
* Con MongoDB Atlas hay que permitir en *Network Access* la IP desde la que sale el contenedor, que es la misma de la máquina donde corre Docker. Con un MongoDB local, `localhost` dentro del contenedor es el propio contenedor: en Docker Desktop se usa `host.docker.internal` en la URI.

##### Ejecutar el contenedor

```bash
docker run --rm --name shipnow-api --env-file .env.production -p 8080:8080 shipnow-api
```

| Opción | Qué hace |
| --- | --- |
| `--rm` | Borra el contenedor al detenerlo |
| `--name shipnow-api` | Le pone nombre, para referirse a él en otros comandos |
| `--env-file .env.production` | Carga las variables desde el archivo externo |
| `-p 8080:8080` | Publica el puerto: `puerto de la máquina:puerto del contenedor` |
| `shipnow-api` | El nombre de la imagen construida antes |

En producción la API no escribe en la consola, así que la terminal muestra solo las líneas de `npm start`. Para comprobar que arrancó se abre `http://localhost:8080/health` (ver [Probar que funciona](#probar-que-funciona)). Para dejarlo en segundo plano se agrega `-d`, y se detiene con `docker stop shipnow-api`.

**Puerto:** la API escucha en el puerto de `PORT` dentro del contenedor (8080) y `-p` lo publica en la máquina. Para usar otro puerto de la máquina se cambia solo el primer número, por ejemplo `-p 3000:8080`, y se entra por `http://localhost:3000`. Si se cambia `PORT` en el archivo, el segundo número de `-p` tiene que ser el mismo. En Swagger, el botón *Try it out* usa `http://localhost:` más el `PORT` del contenedor, así que para probar desde ahí conviene publicar el 8080.

#### Probar que funciona

Con la API corriendo (con Compose o con `docker run`):

| Qué | Dirección | Resultado esperado |
| --- | --- | --- |
| Health check | `http://localhost:8080/health` | `200`, con `"environment": "production"` |
| Swagger | `http://localhost:8080/api/docs` | La documentación, sin los tags Mocks y Logger |
| Endpoint principal | `http://localhost:8080/api/users` | `200`, con `payload`, `page`, `limit`, `total` y `totalPages` |
| Endpoint interno | `http://localhost:8080/loggerTest` | `404`, con `ROUTE_NOT_FOUND` |

Desde la terminal: `curl http://localhost:8080/health`.

#### Logs y archivos cargados

* **Logs:** en producción la API no escribe en la consola, así que `docker logs` solo muestra el arranque de `npm start`. Los logs están en `/app/logs/combined.log` y `/app/logs/error.log`, dentro del contenedor, y se leen con `docker exec shipnow-api tail -n 50 logs/combined.log`. Con Compose el comando es `docker compose exec api tail -f logs/combined.log`, y además quedan guardados en el volumen `logs`.
* **Si el contenedor se detiene apenas arranca:** el motivo (por ejemplo, que no pudo conectarse a la base) queda como `fatal` en `logs/error.log`. Con Compose se lee con `docker compose run --rm --no-deps api cat logs/error.log`. Con `docker run` hace falta haberlo ejecutado con el volumen de logs (`-v shipnow-logs:/app/logs`, como en el comando de abajo), y se lee con `docker run --rm -v shipnow-logs:/app/logs shipnow-api cat logs/error.log`.
* **Archivos cargados:** se guardan en `/app/uploads`, dentro del contenedor. Con Docker Compose ya están en un volumen. Con `docker run` **se pierden cuando el contenedor se borra**. La base guarda solo la metadata, así que quedaría apuntando a archivos que ya no existen. Con `docker run` se conservan montando un volumen:

```bash
docker run --rm --name shipnow-api --env-file .env.production -p 8080:8080 -v shipnow-uploads:/app/uploads -v shipnow-logs:/app/logs shipnow-api
```

El volumen `shipnow-uploads` conserva los archivos entre un contenedor y el siguiente; `shipnow-logs` hace lo mismo con los logs. Como los archivos están en el disco de ese volumen, con varias instancias de la API no se compartirían: para escalar horizontalmente habría que pasar a un almacenamiento externo.

#### Qué no se sube

| Qué | Dónde se ignora |
| --- | --- |
| `.env`, `.env.production`, `.env.test` | `.gitignore` y `.dockerignore` |
| `logs`, `node_modules`, `coverage` y el contenido de `uploads` (salvo los `.gitkeep`) | `.gitignore` y `.dockerignore` |
| `tests`, `.git`, `README.md`, `Dockerfile`, `docker-compose.yml` | `.dockerignore`: están en el repositorio, pero no en la imagen |

#### Tests

La imagen no incluye los tests ni las dependencias de desarrollo, así que la suite se corre en la máquina de desarrollo con `npm test`, contra la base de testing (ver [Testing](#testing)).

## Limitaciones conocidas y mejoras posibles

La API cumple lo que se describe en este README, pero tiene límites que conviene tener en cuenta antes de usarla con clientes reales:

| Tema | Situación actual | Mejora posible |
| --- | --- | --- |
| Autenticación y autorización | No hay login ni permisos: cualquier cliente puede usar todos los endpoints. Los roles (`admin`, `customer`, `store`, `driver`) existen en el modelo, pero no restringen el acceso | Agregar autenticación con JWT y controlar los permisos según el rol |
| CORS | Si no se define `CLIENT_URL`, se aceptan peticiones de cualquier origen | En producción, definir siempre `CLIENT_URL` |
| Validación de archivos | Se valida el tipo que declara el cliente (`mimetype`), no el contenido real del archivo | Verificar la firma del archivo (sus primeros bytes) antes de guardarlo |
| Almacenamiento de archivos | Los archivos se guardan en el disco del servidor o del volumen de Docker. Con varias instancias de la API no se compartirían | Usar un almacenamiento externo, como un servicio de objetos en la nube |
| MongoDB de Docker Compose | No tiene usuario ni contraseña: está pensada para levantar y evaluar el proyecto, y su puerto no se publica fuera de la red de Compose | Para un despliegue real, usar una base con credenciales, como Atlas |
| Dependencias | `npm audit` todavía informa vulnerabilidades en el driver de MongoDB (a través de mongoose 8) y en `swagger-jsdoc`. Solo se resuelven con cambios de versión mayor | Actualizar a mongoose 9 y revisar la versión de `swagger-jsdoc`, corriendo la suite completa |

## Autor

Marcos Santiago Carrizo
[MSantiagoCarrizo](https://github.com/MSantiagoCarrizo)