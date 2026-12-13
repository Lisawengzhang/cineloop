# Plan de activación
- **Interested Prospects:** sin compras confirmadas, al menos un voto, email utilizable y consentimiento vigente. Oferta: recordatorio de un reestreno. Resultado: primera compra.
- **Second Visit Opportunity:** una compra válida entre 30 y 36 días antes de la fecha de referencia. El journey se activa el día 30; excluye repetidores y clientes sin permiso o canal utilizable. Medir segunda compra durante los 30 días siguientes para tratamiento y control; no se envían mensajes en esta demostración.
- Asignación determinista por ID: objetivo teórico de 20% en muestras grandes; control observado del ejercicio: 2/7 (28,6%) en Second Visit y 3/8 (37,5%) en Interested Prospects. No confundir resultados históricos con efecto incremental.
- Cada recuento, vista previa y exportación se calcula en PostgreSQL mediante cineloop_audience. El CSV contiene únicamente ID y email ficticio. La definición del segmento se guarda en Supabase, separada por token de navegador.
- La demo pública no autentica operadores reales. Las propuestas de revisión no cambian la base de referencia.

## Decisión y medición al 08/12/2026

Cuando se confirma el reestreno, se seleccionan los 8 prospectos con voto y permiso, y el mensaje se adapta al título votado. Se excluyen compradores. Cinco reciben el aviso simulado y tres quedan en control sin aviso. Se mediría la primera compra confirmada en 30 días sobre asignados de cada grupo.

Al cumplirse 30 días de la primera compra se comprueba que siga siendo la única. El corte semanal recoge 7 personas (5 tratamiento y 2 control), incluida Ana García, ID 52, en tratamiento. El mensaje propone volver al cine. Se vuelve a comprobar el permiso y la dirección antes del envío y se cancela si ya hubo segunda compra. El control no recibe el estímulo.

Indicador principal por grupo = personas asignadas con segunda compra confirmed en los 30 días posteriores a la entrada / personas asignadas con seguimiento completo. La diferencia en puntos porcentuales entre grupos sería el efecto estimado. Los controles de 37,5 % y 28,6 % surgen de asignar a control los IDs divisibles por cinco. Con muestras tan pequeñas no se puede concluir que el journey funcione. No hay envíos reales ni seguimiento futuro en este corte.
