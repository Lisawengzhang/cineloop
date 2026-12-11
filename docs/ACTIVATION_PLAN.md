# Plan de activación
- **Interested Prospects:** sin compras confirmadas, al menos un voto, email utilizable y consentimiento vigente. Oferta: recordatorio de un reestreno. Resultado: primera compra.
- **Second Visit Opportunity:** una compra válida entre 30 y 36 días antes de la fecha de referencia. El journey se activa el día 30; excluye repetidores y clientes sin permiso o canal utilizable. Medir segunda compra durante los 30 días siguientes para tratamiento y control; no se envían mensajes en esta demostración.
- Asignación determinista por ID: objetivo teórico de 20% en muestras grandes; control observado del ejercicio: 2/7 (28,6%) en Second Visit y 3/8 (37,5%) en Interested Prospects. No confundir resultados históricos con efecto incremental.
- Cada recuento, vista previa y exportación se calcula en PostgreSQL mediante cineloop_audience. El CSV contiene únicamente ID y email ficticio. La definición del segmento se guarda en Supabase, separada por token de navegador.
- La demo pública no autentica operadores reales. Las propuestas de revisión no cambian la base de referencia.
