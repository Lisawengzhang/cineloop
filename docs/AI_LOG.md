# Registro de IA
Claude generó los CSV sintéticos, resultados esperados, esquema y verificador de referencia. ChatGPT construyó el prototipo y lo adaptó a dichos datos. La primera versión dependía de tres registros del navegador y después de 201 perfiles. El verificador compara el conjunto suministrado; generador y resultados esperados fueron asistidos por IA, por lo que constituye evidencia de reproducibilidad, no validación independiente.

La API inicialmente devolvía 502 por falta de SELECT en service_role; se corrigieron los permisos del servidor y se mantuvo RLS. Se corrigió la atribución de adquisición utilizando la primera alta válida con canal conocido. La exportación ahora exige validación SQL de consentimiento. La clave pública legacy anon dejó de estar embebida en código y se configuró en Vercel. **No se ha rotado la clave antigua.** Es una clave pública legacy, no service_role; cambiarla requiere coordinar credenciales y despliegues para no interrumpir la web.

Auditorías posteriores: separar fuentes Live/Demo, explicar los canales desconocidos y conversión cero, corregir cohortes y nombres en el generador, rellenar las 16 revisiones con evidencias, preservar las cifras académicas, incorporar selector de dataset y rutas hash. Las acciones de revisión de la demo no cambian las identidades compartidas. Los pesos de match no son probabilidades. Los controles observados son 2/7 y 3/8; el 20% es objetivo teórico.

Cuarta revisión: indicadores de segunda compra, repetición, recuperación, RFM, ingresos por ciclo de vida, gráficas SVG y modelo comercial ficticio para los 480 perfiles. Se registra una primera observación mensual de calidad en Supabase y se habilita el borrado de segmentos del propio navegador. Se incorporaron los 30 carteles aportados por Lisa, con créditos en POSTER_SOURCES.md, incluidos los carteles seleccionados para Dune y Avengers. Lisa debe revisar los resultados, decidir y explicar las limitaciones, y grabar su vídeo de tres minutos.

Retoques finales: datos de simulación materializados en un fichero canónico, campañas con variación reproducible por canal y 36 alias de presentación ficticios, explícitamente marcados, para contactos sin nombre válido. No se alteraron las identidades, sus fuentes o los recuentos. La rotación de la clave legacy continúa pendiente; no se afirma que haya ocurrido.

Se implementó la revisión persistente mediante autorización por rol y políticas RLS; las propuestas no ejecutan fusiones del conjunto fijo. No se provisionó una cuenta de operador, por lo que la prueba autenticada queda pendiente.

### 12/12/2026 · Indicadores del Dashboard

Con ayuda de IA se añadieron los bloques de clientes, campañas, fidelidad, demanda y calidad, las fórmulas y dos gráficos SVG accesibles. Se revisó el coste del vale (400 puntos). Las bajas, fallos de entrega y canjes previos se simularon con semilla fija, sin modificar las fuentes académicas. El recuento del archivo es de 1.059 reservas, frente a las 1.441 del encargo. Se comprobó la referencia académica y la separación de los tres modos.
