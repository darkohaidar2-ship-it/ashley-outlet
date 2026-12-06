/**
 * Vercel Serverless Function: /api/ai-stage
 * Uses Google Gemini Interactions API (gemini-nano-banana-2.1) to composite
 * furniture or accessory photos into festive Christmas showroom/podium scenes.
 */
export default async function handler(req, res) {
  if (req.method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
    return res.status(200).end();
  }

  if (req.method === 'GET') {
    return res.status(200).json({
      configured: Boolean(process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY),
      model: 'gemini-nano-banana-2.1',
    });
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const body = typeof req.body === 'string' ? JSON.parse(req.body) : (req.body || {});
    const resolvedKey = (body.apiKey || process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY || '').trim();

    if (!resolvedKey) {
      return res.status(400).json({
        error: 'MISSING_API_KEY',
        message: 'تکایە کلیلی Gemini API دابنێ (لە ناو ستۆدیۆکە یان لە Vercel GEMINI_API_KEY).',
      });
    }

    const {
      prompt,
      productImageBase64,
      productMimeType = 'image/jpeg',
      stageImageBase64,
      stageMimeType = 'image/jpeg',
      aspectRatio = '1:1',
    } = body;

    if (!productImageBase64 || !prompt) {
      return res.status(400).json({ error: 'Missing required productImageBase64 or prompt' });
    }

    const inputParts = [
      { type: 'text', text: prompt },
      { type: 'image', mime_type: productMimeType, data: productImageBase64 },
    ];

    if (stageImageBase64) {
      inputParts.push({ type: 'image', mime_type: stageMimeType, data: stageImageBase64 });
    }

    const allowedRatios = new Set(['1:1', '3:4', '4:3', '4:5', '5:4', '9:16', '16:9']);
    const safeRatio = allowedRatios.has(aspectRatio) ? aspectRatio : '1:1';

    const upstream = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'x-goog-api-key': resolvedKey,
        'Content-Type': 'application/json',
        'Api-Revision': '2026-05-20',
      },
      body: JSON.stringify({
        model: body.model || 'gemini-nano-banana-2.1',
        input: inputParts,
        response_format: {
          type: 'image',
          aspect_ratio: safeRatio,
          image_size: '2K',
        },
      }),
    });

    const data = await upstream.json();

    if (!upstream.ok) {
      const errMsg = data?.error?.message || data?.message || `Gemini API HTTP ${upstream.status}`;
      return res.status(upstream.status).json({ error: errMsg });
    }

    // Extract image from REST steps array
    let outputImage = null;
    if (Array.isArray(data?.steps)) {
      for (const step of data.steps) {
        if (step?.type === 'model_output' && Array.isArray(step.content)) {
          for (const part of step.content) {
            if (part?.type === 'image' && part?.data) {
              outputImage = {
                data: part.data,
                mimeType: part.mime_type || 'image/png',
              };
            }
          }
        }
      }
    }

    if (!outputImage && Array.isArray(data?.outputs)) {
      for (const out of data.outputs) {
        if (out?.type === 'image' && out?.data) {
          outputImage = {
            data: out.data,
            mimeType: out.mime_type || 'image/png',
          };
        }
      }
    }

    if (!outputImage) {
      return res.status(502).json({
        error: 'NO_IMAGE_RETURNED',
        message: 'مۆدێلەکە وێنەی نەگەڕاندەوە، تکایە دووبارە هەوڵبدەرەوە.',
      });
    }

    return res.status(200).json({
      imageData: outputImage.data,
      mimeType: outputImage.mimeType,
      interactionId: data.id || null,
    });
  } catch (err) {
    return res.status(500).json({
      error: 'SERVER_ERROR',
      message: err?.message || 'Unexpected error generating AI stage composite',
    });
  }
}
