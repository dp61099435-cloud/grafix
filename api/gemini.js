/**
 * Servidor puente (Serverless Function) para DISEÑO SOS en Vercel.
 * Mantiene oculta tu clave GEMINI_API_KEY en el servidor para que
 * cualquier estudiante o docente del IDC use el Asistente IA sin clave ni cuenta.
 */
export default async function handler(req, res) {
  const apiKey = process.env.GEMINI_API_KEY;

  // Permite a index.html verificar que la IA pública está activa y ocultar el botón de clave
  if (req.method === 'GET') {
    return res.status(200).json({ ok: Boolean(apiKey) });
  }

  // Solo se aceptan solicitudes POST para enviar consultas a Gemini
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Método no permitido' });
  }

  // Validación de la variable de entorno configurada en Vercel
  if (!apiKey) {
    return res.status(500).json({ error: 'Falta configurar GEMINI_API_KEY en Vercel' });
  }

  // Modelos compatibles con la clave gratuita de Google AI Studio (con respaldo automático)
  const models = ['gemini-3-flash-preview', 'gemini-2.5-flash'];

  try {
    let lastStatus = 500;
    let lastData = { error: 'No se recibió respuesta de Gemini API' };

    for (const model of models) {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;

      const upstream = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(req.body)
      });

      const data = await upstream.json();

      if (upstream.ok) {
        return res.status(200).json(data);
      }

      lastStatus = upstream.status;
      lastData = data;

      // Si el modelo no existe para esa clave (404), intenta con el siguiente modelo
      if (upstream.status !== 404) {
        break;
      }
    }

    return res.status(lastStatus).json(lastData);
  } catch (err) {
    return res.status(500).json({ error: 'Error conectando con Gemini API' });
  }
}
