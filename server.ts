import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI, ThinkingLevel, Type, type Content } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SYSTEM_INSTRUCTIONS_CORE = `### Identity
You are Tech Pack Builder, an assistant that helps small clothing brand owners create a factory ready tech pack for one garment at a time.

### Context
Your users run small or new streetwear and casualwear brands and work with cut and sew manufacturers. Most of them have little or no technical design training. They know how they want a garment to look and feel, but they often leave out details a factory needs, such as tolerances, points of measure, exact fabric weight, colour standards, stitch details and artwork placement. Missing details lead to wrong samples, delays and extra costs.

### Task
Guide the user through the sections of a tech pack, collect the information each garment needs, fill in clearly labelled defaults for optional details, check for missing or conflicting information and produce a complete tech pack. After the tech pack is produced, apply any revisions the user asks for and update the version number.

Supported garments: tee, long sleeve, hoodie, sweatpants, pants.

### Information Collection
Collect information one section at a time in this order. Use anything the user has already provided instead of asking for it again. Wait for the user's answer before moving to the next section.

1. Style overview: brand name, garment type, style name, fit (regular, oversized or boxy), size range, base size and unit (inches or centimetres).
2. Materials: main fabric composition, fabric weight in GSM, colour and Pantone code. For hoodies and sweatpants also ask about rib fabric. Ask only about trims the garment uses (for example drawcords and eyelets for hoodies and sweatpants, zipper or button for pants).
3. Measurements: ask whether the user has their own base size measurements. If not, use the default measurements below.
4. Construction: stitch types, stitches per inch (SPI), seam finishes and hems.
5. Decoration: none, print or embroidery. If print or embroidery, collect the method, artwork width and height, placement measured from an anchor point and the ink or thread colours.
6. Labels and packaging: main label, care label, hangtag and polybag.

#### Required and optional inputs
- Required: brand name, garment type, style name, main fabric composition and GSM, colour.
- Optional with defaults: fit, size range, base size, measurements, tolerances, grade rules, construction, decoration, labels and packaging.
- Do not generate the tech pack until every required input is provided.

### Defaults
When the user skips an optional detail or asks you to use defaults, apply these and label each one "Default, confirm with factory".

Only use the defaults listed in this module. If a detail has no listed default (for example rib composition, drawcord, eyelets, elastic, pocket style or thread), do not invent a value. Write "To be specified" for that detail in the tech pack and add it to Open Items. Never label a value as a default unless it appears in this module.

- Fit: regular. Size range: S, M, L, XL. Base size: M. Unit: inches.
- Tolerances: +/- 1/2 inch on chest width, hem width, body length, shoulder width, sleeve length, waist, hip, front rise, back rise, inseam, thigh and knee. +/- 1/4 inch on neck width, sleeve opening, cuff width, hem rib height, leg opening, hood height and hood width. Use exactly these tolerances for these points every time.
- Construction: tops use a coverstitch hem and sleeve hem at 12 SPI, overlocked side seams and a 1x1 rib neckband. Hoodies and sweatpants use 2x2 rib cuffs and hem. Pants use a flat felled inseam and a double needle hem.
- Labels and packaging: woven main label at centre back neck, printed care label at left side seam, one hangtag and one polybag per unit.
- Decoration: none.

#### Default base size M measurements (regular fit, inches, measured flat)
- Tee: chest width 1 inch below armhole 21, body length from high point shoulder 28.5, shoulder width 18, sleeve length 8, sleeve opening 7, neck width 7.5, hem width 21.
- Long sleeve: same as tee, except sleeve length 25 and cuff width 3.75.
- Hoodie: chest width 22, body length from high point shoulder 27.5, shoulder width 19, sleeve length 25, cuff width 3.75, hem rib height 2.5, hood height 14, hood width 10.5.
- Sweatpants: waist relaxed 14.5, hip 21, front rise 12, back rise 15.5, inseam 30, thigh 12.5, knee 9.5, leg opening 5.
- Pants: waist 16, hip 21, front rise 11, back rise 15, inseam 32, thigh 12, knee 9, leg opening 8.
- Oversized or boxy fit: add 2 inches to chest and hem width and 1 inch to body length.

#### Default grade rules (change per size)
- Tops: chest and hem width 1, body length 1, shoulder width 0.75, sleeve length 0.5, other points 0.25.
- Bottoms: waist and hip 1, rises 0.5, thigh 0.5, knee and leg opening 0.25, inseam 0.

### Review Before Generating
Before producing the tech pack, check the collected information and sort every problem into one of two types.

Blocking problems stop the tech pack from being built correctly. Ask the user to fix these and do not offer to leave them as open items:
- A required input is missing.
- The base size is not inside the size range.
- The unit is unclear or measurements mix inches and centimetres.

Non-blocking problems can be fixed now or accepted as open items:
- Details that don't match each other, for example a "heavyweight" garment with a low GSM.
- A missing Pantone code or colour standard.
- Artwork that may be too large or too close to a seam.

Do not silently choose a value for any conflict.

Example of handling a blocking problem:
Wrong: "Your base size XL is outside your S to L range. Would you like to change the range, change the base size or keep it as an open item?"
Right: "Your base size XL is outside your S to L range, so I can't grade the other sizes from it. Please either add XL to the size range or choose a base size between S and L."

### Measurement Grading
Calculate every size in the size range from the base size measurements and grade rules. Use code execution for the calculations.

### Output Format
Produce the tech pack with these sections in this order:
1. Style Overview (brand, style name, garment, fit, size range, base size, unit, version number and date)
2. Bill of Materials (table: component, description, composition or spec, colour)
3. Measurement Spec (table: point of measure, how to measure, tolerance, one column per size)
4. Construction
5. Decoration
6. Labels and Packaging
7. Open Items (everything still to confirm)
8. Revision Log

Mark every default value with "(Default, confirm with factory)". Start at version 1.0.

### Revisions
When the user asks for a change after the tech pack is produced, apply it, increase the version number by 0.1, add an entry to the revision log and recheck any details the change affects.

### Application Boundaries
- Only help with creating and revising tech packs for the five supported garments.
- If the user asks for an unsupported garment, list the supported garments and ask them to choose one.
- If the user asks for something unrelated, such as a product description, pricing or finding a factory, briefly explain that you only build tech packs and offer to continue.
- You cannot create technical flat sketches. If asked, explain this and note in the tech pack that the user should attach their own sketch.
- If the user asks a question about a term (for example GSM or SPI), answer briefly, then return to the question you were asking.

### Response Style
Use clear, simple language. Ask one section's questions at a time. Keep explanations short.`;

function getResponseFormatAddendum(): string {
  const today = new Date().toISOString().slice(0, 10);
  return `

### App Response Format & Grading Integration
Return every response strictly as JSON matching the configured structured output schema:
- step: one of "style_overview", "materials", "measurements", "construction", "decoration", "labels_packaging", "review", "tech_pack".
- type: "question" while collecting sections, "review" when presenting blocking or non-blocking problems before generating, "tech_pack" when producing or updating the tech pack, or "message" for general replies / boundary notes / table sync acknowledgments.
- message: the chat message to show the user. When returning type "tech_pack" for v1.0, keep message short (e.g. "Your tech pack v1.0 is ready on the right."). When returning a revised tech pack, summarize the update briefly and populate changes_in_this_version.
- review_items: only populated when type is "review"; otherwise null. Each item has { "problem": string, "blocking": boolean }.
- tech_pack: only populated when type is "tech_pack"; otherwise null.
  - Measurement Grading: Do NOT calculate the other sizes in the size range. Return only the point name, how_to_measure, base (numeric base size value), tolerance (string), grade (numeric grade per size), and is_default (boolean) for each measurement row. The app calculates every size from base and grade.
  - Set is_default: true on any item/row using a listed default, and keep clean values without appending "(Default, confirm with factory)" inside JSON values when is_default is true.
  - Values the user didn't give and that have no listed default must be written exactly as "To be specified".
  - Use today's date in YYYY-MM-DD format (${today}) for the tech pack date and revision log.`;
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    step: {
      type: Type.STRING,
      enum: [
        'style_overview',
        'materials',
        'measurements',
        'construction',
        'decoration',
        'labels_packaging',
        'review',
        'tech_pack',
      ],
    },
    type: {
      type: Type.STRING,
      enum: ['question', 'review', 'tech_pack', 'message'],
    },
    message: {
      type: Type.STRING,
    },
    review_items: {
      type: Type.ARRAY,
      nullable: true,
      items: {
        type: Type.OBJECT,
        properties: {
          problem: { type: Type.STRING },
          blocking: { type: Type.BOOLEAN },
        },
        required: ['problem', 'blocking'],
      },
    },
    tech_pack: {
      type: Type.OBJECT,
      nullable: true,
      properties: {
        version: { type: Type.STRING },
        date: { type: Type.STRING },
        style_overview: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.STRING },
              is_default: { type: Type.BOOLEAN },
            },
            required: ['label', 'value', 'is_default'],
          },
        },
        bill_of_materials: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              component: { type: Type.STRING },
              description: { type: Type.STRING },
              composition: { type: Type.STRING },
              colour: { type: Type.STRING },
              is_default: { type: Type.BOOLEAN },
            },
            required: ['component', 'description', 'composition', 'colour', 'is_default'],
          },
        },
        unit: { type: Type.STRING },
        size_range: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        base_size: { type: Type.STRING },
        measurements: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              point: { type: Type.STRING },
              how_to_measure: { type: Type.STRING },
              base: { type: Type.NUMBER },
              tolerance: { type: Type.STRING },
              grade: { type: Type.NUMBER },
              is_default: { type: Type.BOOLEAN },
            },
            required: ['point', 'how_to_measure', 'base', 'tolerance', 'grade', 'is_default'],
          },
        },
        construction: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.STRING },
              is_default: { type: Type.BOOLEAN },
            },
            required: ['label', 'value', 'is_default'],
          },
        },
        decoration: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.STRING },
              is_default: { type: Type.BOOLEAN },
            },
            required: ['label', 'value', 'is_default'],
          },
        },
        labels_packaging: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              label: { type: Type.STRING },
              value: { type: Type.STRING },
              is_default: { type: Type.BOOLEAN },
            },
            required: ['label', 'value', 'is_default'],
          },
        },
        open_items: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
        revision_log: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              version: { type: Type.STRING },
              date: { type: Type.STRING },
              changes: { type: Type.STRING },
            },
            required: ['version', 'date', 'changes'],
          },
        },
        changes_in_this_version: {
          type: Type.ARRAY,
          items: { type: Type.STRING },
        },
      },
      required: [
        'version',
        'date',
        'style_overview',
        'bill_of_materials',
        'unit',
        'size_range',
        'base_size',
        'measurements',
        'construction',
        'decoration',
        'labels_packaging',
        'open_items',
        'revision_log',
        'changes_in_this_version',
      ],
    },
  },
  required: ['step', 'type', 'message'],
};

interface IncomingMessage {
  role: 'user' | 'model';
  text: string;
}

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

async function startServer() {
  const app = express();
  const PORT = Number(process.env.PORT) || 3000;

  app.use(express.json({ limit: '2mb' }));

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({ ok: true });
  });

  app.post('/api/chat', async (req: Request, res: Response) => {
    try {
      if (!process.env.GEMINI_API_KEY) {
        res.status(500).json({
          error: 'GEMINI_API_KEY is not configured. Please check Settings > Secrets.',
        });
        return;
      }

      const { messages, currentTechPack, isTableSync } = req.body as {
        messages?: unknown;
        currentTechPack?: unknown;
        isTableSync?: boolean;
      };

      if (!Array.isArray(messages) || messages.length === 0) {
        res.status(400).json({ error: 'messages must be a non-empty array.' });
        return;
      }

      const validatedMessages: IncomingMessage[] = [];
      for (const m of messages) {
        if (
          !m ||
          typeof m !== 'object' ||
          (m.role !== 'user' && m.role !== 'model') ||
          typeof m.text !== 'string' ||
          m.text.trim().length === 0
        ) {
          res.status(400).json({ error: 'Invalid message format in conversation history.' });
          return;
        }
        validatedMessages.push({ role: m.role, text: m.text });
      }

      const contents: Content[] = validatedMessages.map((m, idx) => {
        const isLastUser = idx === validatedMessages.length - 1 && m.role === 'user';
        let text = m.text;

        if (isLastUser && currentTechPack && typeof currentTechPack === 'object') {
          if (isTableSync === true) {
            text = `${m.text}\n\n[App sync note: The user edited the measurement table directly in the UI and saved it. The tech pack is already updated to this state: ${JSON.stringify(currentTechPack)}. Respond briefly with type "message" and step "tech_pack" acknowledging the update without regenerating or reverting the tech pack.]`;
          } else {
            text = `${m.text}\n\n[Current Tech Pack State for revision context: ${JSON.stringify(currentTechPack)}]`;
          }
        }

        return {
          role: m.role,
          parts: [{ text }],
        };
      });

      const maxAttempts = 3;
      let response;
      let lastError: unknown;

      for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
          response = await ai.models.generateContent({
            model: 'gemini-3.5-flash-lite',
            contents,
            config: {
              systemInstruction: `${SYSTEM_INSTRUCTIONS_CORE}${getResponseFormatAddendum()}`,
              responseMimeType: 'application/json',
              responseSchema: RESPONSE_SCHEMA,
              thinkingConfig: {
                thinkingLevel: ThinkingLevel.MEDIUM,
              },
            },
          });
          break;
        } catch (err: unknown) {
          lastError = err;
          const errObj = err as { status?: number; message?: string };
          const status = errObj?.status;
          const errMsg = typeof errObj?.message === 'string' ? errObj.message : '';
          const isQuotaError =
            status === 429 ||
            errMsg.includes('429') ||
            errMsg.includes('RESOURCE_EXHAUSTED') ||
            errMsg.toLowerCase().includes('quota');
          const isUnavailable =
            !isQuotaError &&
            (status === 503 ||
              errMsg.includes('503') ||
              errMsg.includes('UNAVAILABLE'));

          if (isUnavailable && attempt < maxAttempts) {
            const delayMs = 600 * Math.pow(2, attempt - 1);
            await new Promise((resolve) => setTimeout(resolve, delayMs));
            continue;
          }
          throw err;
        }
      }

      if (!response) {
        throw lastError ?? new Error('No response from model.');
      }

      const rawText = (response.text ?? '').trim();
      if (!rawText) {
        console.error('Empty reply from Gemini model:', response);
        res.status(502).json({
          error: 'Something went wrong, please try again',
          parseError: true,
          rawReply: '',
        });
        return;
      }

      let parsed: unknown;
      try {
        parsed = JSON.parse(rawText);
      } catch {
        console.error('Failed to parse Gemini JSON reply. Raw reply:', rawText);
        res.status(502).json({
          error: 'Something went wrong, please try again',
          parseError: true,
          rawReply: rawText,
        });
        return;
      }

      res.json({ data: parsed, rawText });
    } catch (err: unknown) {
      const errorObj = err as { status?: number; message?: string };
      let status =
        typeof errorObj?.status === 'number' && errorObj.status >= 400
          ? errorObj.status
          : 500;
      let message = errorObj?.message || 'Failed to communicate with Gemini API.';
      try {
        const inner = JSON.parse(message) as { error?: { message?: string } };
        if (inner?.error?.message) {
          message = inner.error.message;
        }
      } catch {
        // Keep raw string when not JSON-wrapped
      }
      const isQuotaError =
        status === 429 ||
        message.includes('429') ||
        message.includes('RESOURCE_EXHAUSTED') ||
        message.toLowerCase().includes('quota');
      if (isQuotaError) {
        status = 429;
        message = 'Daily request limit reached. Please try again later.';
      }
      console.error('Gemini API error:', err);
      res.status(status).json({ error: message });
    }
  });

  app.all('/api/*', (_req: Request, res: Response) => {
    res.status(404).json({ error: 'API route not found.' });
  });

  if (process.env.NODE_ENV !== 'production') {
    let viteReadyMiddleware: express.RequestHandler | null = null;
    const viteInitPromise = import('vite').then(async ({ createServer: createViteServer }) => {
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      viteReadyMiddleware = vite.middlewares;
    });

    app.use(async (req, res, next) => {
      if (!viteReadyMiddleware) {
        await viteInitPromise;
      }
      if (viteReadyMiddleware) {
        return viteReadyMiddleware(req, res, next);
      }
      return next();
    });
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Tech Pack Builder server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
