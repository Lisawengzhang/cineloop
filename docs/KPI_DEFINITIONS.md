# Diccionario de indicadores
## Dataset académico (fecha fija 08/12/2026)
- Segunda compra a 30, 60 y 90 días: compradores que hicieron su segunda compra dentro del plazo / compradores cuya primera compra tiene al menos ese plazo de seguimiento. El tiempo medio es la diferencia en días entre las dos primeras compras válidas de los repetidores.
- Repetición: clientes con al menos dos compras válidas / clientes con al menos una compra válida.
- Recuperación histórica: compradores con un intervalo superior a 270 días entre dos compras consecutivas / compradores. No implica efecto causal de una campaña.
- Ingreso por contacto: ingresos netos / contactos activos. Ingreso por cliente: ingresos netos / compradores válidos. Se desglosa por ciclo de vida, incluidos prospectos sin compra.
- RFM: recencia ≤30, 31–270, >270 o sin compra; frecuencia ≥3, 2, 0–1 pedidos; valor ≥100 €, 30–99,99 €, <30 €.
- Inalcanzables: falta de email utilizable o email utilizable sin permiso. Son motivos exclusivos; el canal de adquisición desconocido no equivale a falta de canal de contacto.
- Calidad: foto mensual de los seis indicadores observados. No se inventan datos históricos.
- Ventas por canal: entradas confirmadas agrupadas por canal de adquisición del contacto, no canal de compra. No se calcula impacto incremental del journey sin resultados de tratamiento/control.
## Simulación Demo (480 perfiles)
- Conversión voto-reserva: pares perfil–película con reserva de la misma película en o después de la fecha del voto / pares votados. Las fechas históricas de esta simulación son ficticias, no resultados de la base académica.
- Ocupación: entradas / aforo de las sesiones simuladas. Aforo variable por sala.
- CLV estimado de dos años: ingresos observados de la simulación / compradores × 2; supuesto de un año de observación y gasto anual estable. No estima margen ni descuento.
- CAC: coste ficticio de adquisición / compradores. ROAS: ingresos ficticios atribuidos a campaña / coste de envío.
- Aperturas, clics, compras: número de eventos de cada tipo / envíos de campaña. Los eventos están simulados y no se envían correos reales.
- Embudo: visitas simuladas (eventos), registros, primeros compradores y segundos compradores (perfiles únicos).
- Demanda por ciudad y género: votos por ciudad del perfil y género de película, no aforo ni previsión de asistencias.
- Los campos generados de frecuencia, nivel, cine preferido, fecha/canal de permiso y adquisición se guardan en data/engagement.json y Supabase; no se modifican los contactos académicos.

La distribución ponderada de ciudades, géneros y campos de perfil se materializa también en Supabase mediante el seed generado desde data/engagement.json; las fechas y eventos de campañas se guardan en el fichero canónico; las sesiones se agregan para el dashboard. Para evitar que todos los compradores sean repetidores, un subconjunto determinista del historial inicial conserva una sola compra; los nuevos eventos del usuario se preservan. Las sesiones agrupan reservas por película, ciudad y fecha y usan aforos de 48, 72, 96 o 120 plazas.
