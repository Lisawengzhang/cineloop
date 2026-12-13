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

## Dashboard · 12 de diciembre de 2026

**Clientes.** Fecha de corte 08/12/2026. Churn = compradores cuya última compra válida tiene más de 270 días / compradores. Se muestra también el numerador. Gasto medio por pedido = ingresos netos / pedidos válidos. Entradas medias = entradas / pedidos válidos. En Academic se cuentan compras confirmadas de importe positivo. En Demo se usa el precio total de cada reserva y sus plazas. Frecuencia Demo = reservas / compradores del periodo (1.059 / 360 en el archivo inicial).

**Calidad académica.** Consentimiento por canal = contactos con permiso / activos del canal de captación. Unknown agrupa atribuciones ausentes. Alcance = activos con email válido y permiso vigente / activos, 90 / 227. Los 137 restantes son inalcanzables.

**Campañas Demo.** Ingreso por email = atribución de correo / 579 correos. Ingreso por envío = atribución total / 879 envíos, incluidos 300 internos. Cada campaña usa sus propios envíos como denominador de ingresos, aperturas, clics, compras, bajas y rebotes. La baja se limita a esa campaña. Un rebote interno es un fallo de entrega. El generador determinista node scripts/dashboard-events.mjs añade estos eventos solo a la simulación, a partir del perfil, campaña y fecha. No cambia el consentimiento académico.

**Fidelidad Demo.** Perfiles con al menos un canje / perfiles y puntos canjeados / emitidos. Cada vale cuesta 400 puntos. Saldo pendiente = suma de saldos actuales. Emitidos = saldo pendiente + canjeados, sin caducidad. Al no existir historial de canjes inicial, el generador simula un vale previo en una muestra de perfiles con cuatro o más reservas y saldo de hasta 80. Así se conserva el saldo del archivo y no se superan 480 puntos emitidos inicialmente por persona. Distribución = perfiles por saldo / total de perfiles (Member 0–199, Silver 200–399, Premiere desde 400). El panel usa los 480 perfiles con sus cambios locales y excluye los tres ejemplos interactivos adicionales.

**Demanda Demo.** Ocupación diaria = 100 × suma de entradas de las sesiones del día de la semana / suma de sus aforos. Se cuenta una vez cada combinación de identificador de sesión, ciudad y fecha. Cada sala aporta 48, 72, 96 o 120 plazas. Sin aforo se indica «—». El lunes son 151 entradas / 5.640 plazas en 65 sesiones, un 2,68 %. Se cubren los siete días. Solo se observan sesiones con reservas y la muestra no representa la taquilla completa. El ranking ordena por votos y muestra todas las reservas de cada título. La conversión por título y género cuenta votos con al menos una reserva posterior o del mismo día de igual perfil y película / votos del grupo. Se usa el género del título.

## Estados y calendario · 13/12/2026

Academic usa exclusivamente reservas confirmed. Pedidos = número de esas filas (305), entradas = suma de tickets (695) e ingresos netos = suma de amount_eur (6.908,90 €). Se excluyen anulaciones y devoluciones. No se vuelve a descontar el importe excluido. En calidad se divide por activos para email, permiso, ausencia de actividad en 730 días e inalcanzabilidad, por creados para fusiones y por filas cargadas para casos q_* y p5_unique. CAC, coste de envío y ROAS son supuestos ficticios.

Demo utiliza scripts/calendar.mjs con semilla 20261218. Pesos de lunes a domingo 8, 10, 13, 14, 18, 22 y 15 %. Las fechas antiguas representan historial de compras que puede preceder al alta del club. Se retienen los pares convertidos y se adelanta el voto cuando procede. Las sesiones del ejercicio representan solo reservas de estos perfiles. No se debe extrapolar la ocupación al cine entero.
