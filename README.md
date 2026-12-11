# CineLoop — Beyond the Screen
CRM de una cadena de cines ficticia que unifica reservas, altas del club y votos de reestreno en un contacto único. Permite resolución de identidad, activación con consentimiento y análisis comercial.

- [Web pública](https://cineloop-puce.vercel.app/)
- [Dashboard](https://cineloop-puce.vercel.app/#/business/Overview)
- 227 contactos activos, 552 interacciones únicas de 564 filas originales. Fecha de referencia: 8/12/2026. Datos sintéticos.
- La interfaz está en inglés (`lang="en"`) por decisión de diseño; el contenido incluye Madrid, Barcelona y otras ciudades españolas.

## Arquitectura y reproducción
Frontend estático en Vercel, proxy de API en servidor y función Edge de Supabase con JWT verificado. PostgreSQL protege las tablas con RLS. La clave pública legacy se configura en SUPABASE_ANON_KEY en Vercel; no se incluye una clave service_role en el cliente.

1. Ejecutar `node scripts/verify-reference.mjs --export` y `node scripts/build-import.mjs`.
2. En un proyecto Supabase de demostración nuevo, aplicar `supabase/schema.sql`, `supabase/seed.sql`, `supabase/live_connection.sql`, `supabase/activation.sql`, `supabase/demo_expansion.sql` y `supabase/quality_history.sql`.
3. Desplegar `supabase/functions/cineloop-demo/index.ts` con verificación JWT. Actualizar URL del proyecto en el proxy y SUPABASE_ANON_KEY en Vercel.
4. Importar el repositorio en Vercel (Other, raíz del proyecto); vercel.json configura el directorio estático.
5. Comprobar fuente Live · Supabase; sin conexión, se carga una copia local y se deshabilita la exportación sin validación de servidor.
6. Para instalaciones previas, repair_derived.sql corrige nombres, canales y evidencias sin modificar las asignaciones de identidad.

## Datos y métricas
El selector Academic / Simulation / Compare separa la referencia académica de los 480 perfiles de simulación. Compare muestra poblaciones separadas, no suma indicadores incompatibles. La simulación se inicializa desde data/engagement.json, que incluye atributos, reservas fechadas, visitas y envíos ficticios. El modelo del navegador calcula indicadores a partir de esos registros; sus acciones no modifican las tablas académicas. La cola admite decisiones persistentes de operadores autorizados; se registra una propuesta de fusión o descarte sin modificar las identidades académicas congeladas. La cuenta de operador se debe provisionar en Auth con app_metadata.role = cineloop_operator; no existe una cuenta configurada al cierre de esta revisión. Las reglas de segmentos se guardan y eliminan solo dentro del token de navegador. El historial de calidad persiste la primera observación de cada mes en Supabase cuando se utiliza la web, sin inventar meses históricos.

## Entrega
- [Modelo de datos](docs/DATA_MODEL.md)
- [Plan de activación](docs/ACTIVATION_PLAN.md)
- [Diccionario de indicadores](docs/KPI_DEFINITIONS.md)
- [Registro de IA](docs/AI_LOG.md)
- [Notas y guion de entrega](docs/DELIVERY.md)
- [Descripción de los datos](DATA_README.md)

Para habilitar revisiones en una instalación nueva, aplicar supabase/operator_review.sql. El acceso requiere una cuenta de operador autorizada y no expone la clave service_role.
