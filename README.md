<div align="center">

# Smart Weather Dashboard

Aplicación web moderna, responsive y de pantalla completa con información meteorológica actual, pronósticos detallados y fondos animados que se adaptan al clima y al ciclo de día y noche.

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)]()
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)]()
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)]()
[![Responsive](https://img.shields.io/badge/Responsive-Sí-7c3aed?style=for-the-badge)]()
[![OpenWeatherMap](https://img.shields.io/badge/OpenWeatherMap-API-ea580c?style=for-the-badge)]()
[![Open-Meteo](https://img.shields.io/badge/Open--Meteo-API-0ea5e9?style=for-the-badge)]()
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=for-the-badge&logo=vercel&logoColor=white)]()
[![Version](https://img.shields.io/badge/Versión-9.0-2563eb?style=for-the-badge)]()


### Demo en línea

[**Acceder a Smart Weather Dashboard**](https://smart-weather-dashboard-plum.vercel.app/)

**Versión actual:** 2.0

**Estado:** Disponible en producción.

La aplicación se encuentra desplegada en Vercel y está disponible para su consulta desde cualquier navegador, sin necesidad de instalación.

</div>

---

## Descripción

Smart Weather Dashboard es una aplicación meteorológica desarrollada con HTML, CSS y JavaScript puro. Permite consultar las condiciones actuales de distintas localidades del mundo, visualizar pronósticos por horas y de siete días, acceder a datos meteorológicos detallados y consultar un reloj con múltiples zonas horarias.

La interfaz incorpora fondos dinámicos animados que representan las condiciones atmosféricas sin depender de fotografías externas. La versión 9 mejora la visibilidad de la lluvia y la niebla, incorpora un buscador con dos proveedores de geocodificación y ofrece una guía interactiva de bienvenida.

---

## Características principales

| Funcionalidad | Descripción |
| --- | --- |
| Búsqueda de localidades | Autocompletado mediante Photon y Open-Meteo desde dos caracteres |
| Búsqueda directa | Consulta mediante Enter o el botón de búsqueda, sin seleccionar obligatoriamente una sugerencia |
| Coordenadas geográficas | Consultas meteorológicas basadas en latitud y longitud |
| Geolocalización | Consulta del clima de la ubicación del usuario, previa autorización |
| Fondo dinámico | Animaciones atmosféricas mediante CSS y JavaScript |
| Día y noche | Adaptación visual según las condiciones y el indicador diurno o nocturno de la localidad |
| Clima actual | Temperatura, condición atmosférica e icono meteorológico |
| Pronóstico por horas | Evolución horaria de las condiciones meteorológicas |
| Pronóstico de 7 días | Temperaturas máximas y mínimas diarias |
| Estadísticas del día | Humedad, presión, visibilidad, viento, índice UV y punto de rocío |
| Períodos del día | Temperaturas de mañana, tarde y noche |
| Amanecer y atardecer | Horarios correspondientes a la ubicación consultada |
| Unidades | Conversión entre grados Celsius y Fahrenheit |
| Reloj mundial | Hora del dispositivo y zonas horarias seleccionables |
| Historial | Almacenamiento local de hasta ocho localidades con sus coordenadas |
| Navegación por teclado | Selección de sugerencias con flechas, Enter y Escape |
| Bienvenida interactiva | Instrucciones en la primera visita y botón de ayuda permanente |
| Responsive | Diseño adaptable a móvil, tablet y escritorio |

---

## APIs utilizadas

### OpenWeatherMap API

Proporciona las condiciones meteorológicas actuales mediante consultas por coordenadas. La clave se mantiene en el servidor mediante una variable de entorno.

```url
https://api.openweathermap.org/data/2.5/weather
```

### Open-Meteo API

Proporciona pronósticos horarios y de siete días, así como datos complementarios de radiación UV y punto de rocío.

```url
https://api.open-meteo.com/v1/forecast
```

### Photon API

Servicio de geocodificación basado en OpenStreetMap utilizado para localizar ciudades, municipios y otras localidades.

```url
https://photon.komoot.io/api/
```

### Open-Meteo Geocoding API

Proveedor complementario de búsqueda geográfica. Sus resultados se combinan con los de Photon, eliminando coincidencias duplicadas y priorizando nombres relevantes.

```url
https://geocoding-api.open-meteo.com/v1/search
```

### Nominatim API (OpenStreetMap)

Utilizada para geocodificación inversa al consultar la ubicación del usuario, con el objetivo de identificar la localidad y región correspondientes.

```url
https://nominatim.openstreetmap.org/reverse
```

---

## Fondo dinámico inteligente

El sistema interpreta los códigos meteorológicos de OpenWeatherMap y adapta el fondo de manera automática. Las animaciones se generan en el navegador, sin descargar fotografías ni videos de fondo.

| Condición | Efecto visual |
| --- | --- |
| Cielo despejado | Iluminación solar y resplandor ambiental |
| Nublado | Capas de nubes en movimiento |
| Lluvia | Gotas animadas con mayor contraste y profundidad |
| Lluvia intensa | Mayor densidad y velocidad de las precipitaciones |
| Tormenta | Ambiente oscuro y destellos de relámpagos |
| Nieve | Copos en movimiento |
| Niebla | Capas de neblina más visibles y desplazamiento gradual |
| Noche | Luna, estrellas e iluminación nocturna según la condición |

El diseño incorpora transiciones suaves, paneles translúcidos de estilo glassmorphism y compatibilidad con la preferencia de movimiento reducido del sistema.

---

## Guía de uso

1. Abre la aplicación y consulta las instrucciones de bienvenida.
2. Escribe el nombre de una localidad en el buscador.
3. Selecciona una sugerencia o presiona Enter para realizar la consulta.
4. Explora el clima actual, los pronósticos y las estadísticas meteorológicas.
5. Cambia las unidades de temperatura y vuelve a consultar localidades desde el historial de búsqueda.
6. Utiliza el botón de ubicación para consultar el clima de tu entorno, si deseas conceder permiso.

El botón de ayuda permite volver a consultar las instrucciones en cualquier momento.

---

## Tecnologías utilizadas

<div align="center">

[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=flat-square&logo=html5&logoColor=white)]()
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=flat-square&logo=css3&logoColor=white)]()
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat-square&logo=javascript&logoColor=black)]()
[![LocalStorage](https://img.shields.io/badge/LocalStorage-Nativo-6d28d9?style=flat-square)]()
[![Fetch API](https://img.shields.io/badge/Fetch_API-Nativo-0ea5e9?style=flat-square)]()
[![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat-square&logo=nodedotjs&logoColor=white)]()
[![Vercel](https://img.shields.io/badge/Vercel-000000?style=flat-square&logo=vercel&logoColor=white)]()

</div>

---


## Estructura del proyecto

```text
Smart_Weather_Dashboard/
├── api/
│   ├── places.mjs
│   └── weather.mjs
├── .env.example
├── .gitignore
├── index.html
├── style.css
├── script.js
├── README.md
├── v9-welcome.png
├── v9-dashboard.png
├── v9-hourly.png
└── v9-daily.png
```

---


Las capturas de pantalla incluidas en el repositorio documentan la interfaz y las principales funcionalidades de la versión 9 de Smart Weather Dashboard.

---

## Instalación y ejecución local

### Requisitos

- Node.js y npm.
- Una cuenta de Vercel.
- Una clave de OpenWeatherMap.

Desde la carpeta del proyecto, crea un archivo `.env.local` con la siguiente variable:

```env
OPENWEATHER_API_KEY=tu_clave_de_openweathermap
```

Vincula el proyecto a Vercel y ejecuta el servidor de desarrollo:

```bash
npx vercel link
npx vercel dev
```

Abre `http://localhost:3000` en el navegador.

Para el despliegue, configura `OPENWEATHER_API_KEY` en las variables de entorno del proyecto de Vercel. No publiques `.env.local`, claves reales ni la carpeta `.vercel` en GitHub.

---


## Vista previa

### Dashboard principal

Interfaz meteorológica con fondos dinámicos y animaciones que se adaptan a las condiciones climáticas.

<img src="./v9-dashboard.png" width="100%" alt="Dashboard principal">

---

### Bienvenida y guía de uso

Ventana introductoria que explica las principales funcionalidades de la aplicación.

<img src="./v9-welcome.png" width="100%" alt="Ventana de bienvenida">

---

### Panel científico

Consulta detallada del pronóstico meteorológico por horas y de los próximos siete días.

| Pronóstico por horas | Pronóstico de 7 días |
| --- | --- |
| <img src="./v9-hourly.png" width="100%"> | <img src="./v9-daily.png" width="100%"> |

---


## Competencias demostradas

* Integración de múltiples APIs REST mediante Fetch API y manejo de errores.
* Desarrollo de funciones serverless para proteger credenciales y centralizar consultas.
* Geocodificación directa e inversa y consultas meteorológicas por coordenadas.
* Autocompletado con deduplicación, priorización de resultados y navegación por teclado.
* Optimización de consultas mediante debounce, caché en memoria y reutilización de solicitudes pendientes.
* Gestión de historial y preferencias de bienvenida mediante LocalStorage.
* Animaciones y transiciones CSS/JS sin librerías externas.
* Diseño glassmorphism de pantalla completa y adaptación responsive.
* Manejo del DOM, eventos del navegador y geolocalización con permisos.
* Implementación de interfaces de ayuda y preferencias de movimiento reducido.
* Organización del código con separación de responsabilidades y despliegue en Vercel.
* Diagnóstico de errores, optimización y mejora continua del proyecto.

---

## Enfoque profesional

Proyecto orientado a demostrar competencias en desarrollo web mediante una solución funcional, visualmente cuidada y adaptable. Su evolución prioriza la precisión geográfica, la experiencia de usuario, la integración de servicios externos, la protección de credenciales y la mantenibilidad del código.

La sustitución de fotografías externas por animaciones meteorológicas propias reduce la dependencia de servicios de imágenes y proporciona una identidad visual coherente con las aplicaciones de clima convencionales.

---

## Créditos y fuentes de datos

- [OpenWeatherMap](https://openweathermap.org/): condiciones meteorológicas e iconos.
- [Open-Meteo](https://open-meteo.com/): pronósticos y geocodificación.
- [Photon](https://photon.komoot.io/): búsqueda de localidades.
- [OpenStreetMap contributors](https://www.openstreetmap.org/copyright): datos geográficos utilizados por Photon y Nominatim.
- [Vercel](https://vercel.com/): infraestructura de alojamiento y funciones serverless.

La disponibilidad y actualización de los datos dependen de los proveedores externos y sus condiciones de uso.
