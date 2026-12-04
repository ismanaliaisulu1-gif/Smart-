import fs from 'node:fs';
import path from 'node:path';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type {
  AIClassificationResult,
  AssistantMessage,
  CameraDetectionBox,
  CameraEventType,
  ComplaintPriority,
  ComplaintRecord,
  DepartmentId,
  Language,
  UserRole,
} from '../types/city.ts';

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function parseDataUrl(dataUrl: string): { mimeType: string; data: string } | null {
  const match = /^data:(image\/(?:jpeg|jpg|png|webp));base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl);
  if (!match) return null;
  const mimeType = match[1] === 'image/jpg' ? 'image/jpeg' : match[1];
  return { mimeType, data: match[2] };
}

export async function classifyComplaintWithAI(params: {
  description: string;
  address?: string;
  lat?: number;
  lng?: number;
  language: Language;
  photoDataUrl?: string;
  existingComplaints: ComplaintRecord[];
}): Promise<AIClassificationResult> {
  const ai = getGeminiClient();

  const recentRecords = params.existingComplaints.slice(0, 20).map((c) => ({
    id: c.id,
    trackingCode: c.trackingCode,
    category: c.category,
    district: c.district,
    address: c.address,
    lat: c.lat,
    lng: c.lng,
    title: c.title,
    description: c.description,
  }));

  const languageName =
    params.language === 'kk' ? 'Kazakh' : params.language === 'ru' ? 'Russian' : 'English';

  const textPrompt = `You are the AI 109 Intelligent Dispatch System for Kyzylorda, Kazakhstan.
Analyze the citizen complaint below and return a structured JSON triage evaluation.
Respond in ${languageName} for "summary", "duplicateMatch.reason", and "structuredReport".
Keep "category" strictly as one of: "Roads", "Street lighting", "Water supply", "Electricity", "Garbage", "Public transportation", "Environment", "Public safety", "Other infrastructure".
Keep "priority" strictly as one of: "critical", "high", "medium", "low".
Keep "recommendedDepartment" strictly as one of: "administration", "service_109", "emergency", "transport", "housing_municipal", "infrastructure".

Citizen complaint text: "${params.description}"
User-supplied address/location note: "${params.address || 'Not provided'}"
Selected coordinates: ${params.lat ?? 'N/A'}, ${params.lng ?? 'N/A'}

Existing recent 109 complaints for duplicate/cluster check:
${JSON.stringify(recentRecords)}
`;

  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  if (params.photoDataUrl) {
    const parsed = parseDataUrl(params.photoDataUrl);
    if (parsed) {
      parts.push({ inlineData: parsed });
    }
  }
  parts.push({ text: textPrompt });

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING, description: 'Concise 1-sentence issue summary.' },
          category: {
            type: Type.STRING,
            enum: [
              'Roads',
              'Street lighting',
              'Water supply',
              'Electricity',
              'Garbage',
              'Public transportation',
              'Environment',
              'Public safety',
              'Other infrastructure',
            ],
          },
          priority: {
            type: Type.STRING,
            enum: ['critical', 'high', 'medium', 'low'],
          },
          recommendedDepartment: {
            type: Type.STRING,
            enum: [
              'administration',
              'service_109',
              'emergency',
              'transport',
              'housing_municipal',
              'infrastructure',
            ],
          },
          normalizedLocation: { type: Type.STRING },
          district: { type: Type.STRING },
          duplicateMatch: {
            type: Type.OBJECT,
            properties: {
              isDuplicate: { type: Type.BOOLEAN },
              matchedComplaintId: { type: Type.STRING, nullable: true },
              matchedTrackingCode: { type: Type.STRING, nullable: true },
              reason: { type: Type.STRING },
            },
            required: ['isDuplicate', 'reason'],
          },
          structuredReport: {
            type: Type.STRING,
            description: 'Formal 2-3 sentence structured dispatch brief for the municipal department.',
          },
          estimatedResolutionHours: { type: Type.INTEGER },
        },
        required: [
          'summary',
          'category',
          'priority',
          'recommendedDepartment',
          'normalizedLocation',
          'district',
          'duplicateMatch',
          'structuredReport',
          'estimatedResolutionHours',
        ],
      },
    },
  });

  const jsonText = (response.text ?? '{}').trim();
  const parsed = JSON.parse(jsonText) as AIClassificationResult;
  return {
    ...parsed,
    duplicateMatch: {
      isDuplicate: Boolean(parsed.duplicateMatch?.isDuplicate),
      matchedComplaintId: parsed.duplicateMatch?.matchedComplaintId || null,
      matchedTrackingCode: parsed.duplicateMatch?.matchedTrackingCode || null,
      reason: parsed.duplicateMatch?.reason || '',
    },
  };
}

export async function runCityAssistant(params: {
  message: string;
  history: AssistantMessage[];
  language: Language;
  role: UserRole;
  cityContextSummary: string;
}): Promise<string> {
  const ai = getGeminiClient();
  const languageName =
    params.language === 'kk' ? 'Kazakh' : params.language === 'ru' ? 'Russian' : 'English';

  const systemInstruction = `You are QYZYLORDA SMART AI, the official multilingual Smart City assistant for Kyzylorda, Kazakhstan.
Always reply in ${languageName} unless the user explicitly writes in another language and asks to switch.
User mode: ${params.role}.
You help residents, tourists, and city staff with:
- Kyzylorda public transport routes (#1 Central Ring, #7 Tasboget–Center, #11 Railway Station–Left Bank, #18 Airport Express, #24 Akmeshit–University) and nearby stops.
- Official mobility partner taxi booking hints (Airport KZO, Railway Station, Hotels, Attractions).
- Tourism guidance for Kyzylorda region: Korkyt Ata Memorial Complex (~185 km northwest near Karmakshy, monumental kobyz steles), Baikonur Cosmodrome Museum & excursion corridor (~250 km northwest), Syr Darya River Embankment, Aiteke Bi Central Square, Kyzylorda Regional History Museum, Left Bank (Sol Zhagalau) cultural district.
- Drafting clear 109 civic complaints with accurate categories and explaining emergency notifications or Syr Darya flood safety shelters.
Be accurate, concise, structured, and transparent: never invent real-time data beyond the provided live city state below.
Live City State Context:
${params.cityContextSummary}`;

  const historyLines = params.history
    .slice(-8)
    .map((m) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`)
    .join('\n');

  const prompt = historyLines
    ? `${historyLines}\nUser: ${params.message}`
    : params.message;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
    },
  });

  return (response.text ?? '').trim();
}

const ALLOWED_SAMPLE_CAMERAS: Record<string, string> = {
  traffic: 'ai_camera_traffic_sample_1796385172308.jpg',
  flood: 'ai_camera_flood_sample_1796385173141.jpg',
};

export async function analyzeCameraFrameWithAI(params: {
  sampleId?: string;
  imageDataUrl?: string;
  cameraName: string;
  language: Language;
}): Promise<{
  eventType: CameraEventType;
  severity: ComplaintPriority;
  summary: string;
  recommendedDepartment: DepartmentId;
  boxes: CameraDetectionBox[];
}> {
  const ai = getGeminiClient();

  let inlineData: { mimeType: string; data: string } | null = null;
  if (params.sampleId && ALLOWED_SAMPLE_CAMERAS[params.sampleId]) {
    const baseDir = path.resolve(process.cwd(), 'src', 'assets', 'images');
    const resolved = path.resolve(baseDir, ALLOWED_SAMPLE_CAMERAS[params.sampleId]);
    if (!resolved.startsWith(baseDir + path.sep)) {
      throw new Error('Invalid sample camera asset path.');
    }
    const buf = fs.readFileSync(resolved);
    inlineData = {
      mimeType: 'image/jpeg',
      data: buf.toString('base64'),
    };
  } else if (params.imageDataUrl) {
    inlineData = parseDataUrl(params.imageDataUrl);
  }

  if (!inlineData) {
    throw new Error('Please provide a valid camera frame or select a municipal sample feed.');
  }

  const languageName =
    params.language === 'kk' ? 'Kazakh' : params.language === 'ru' ? 'Russian' : 'English';

  const prompt = `You are a municipal computer vision safety analyzer (YOLO/OpenCV-style infrastructure inspection) for Kyzylorda Smart City.
Inspect this authorized public infrastructure camera frame from "${params.cameraName}".
Strict privacy rule: DO NOT perform facial recognition or identify individuals. Focus strictly on infrastructure, traffic, smoke/fire, flooding, obstructions, or garbage accumulation.
Write the "summary" in ${languageName}.
Return normalized bounding boxes in [0..1000] coordinates (x, y, width, height) for up to 4 notable objects or hazard zones.`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: {
      parts: [{ inlineData }, { text: prompt }],
    },
    config: {
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          eventType: {
            type: Type.STRING,
            enum: [
              'Traffic congestion',
              'Road accident',
              'Smoke and fire',
              'Flooding indicator',
              'Road obstruction',
              'Garbage accumulation',
              'Normal operation',
            ],
          },
          severity: {
            type: Type.STRING,
            enum: ['critical', 'high', 'medium', 'low'],
          },
          summary: { type: Type.STRING },
          recommendedDepartment: {
            type: Type.STRING,
            enum: [
              'administration',
              'service_109',
              'emergency',
              'transport',
              'housing_municipal',
              'infrastructure',
            ],
          },
          boxes: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                confidence: { type: Type.NUMBER },
                x: { type: Type.INTEGER },
                y: { type: Type.INTEGER },
                width: { type: Type.INTEGER },
                height: { type: Type.INTEGER },
                severity: { type: Type.STRING, enum: ['critical', 'warning', 'info'] },
              },
              required: ['label', 'confidence', 'x', 'y', 'width', 'height', 'severity'],
            },
          },
        },
        required: ['eventType', 'severity', 'summary', 'recommendedDepartment', 'boxes'],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text);
}

export interface KazakhVoice109AIOutput {
  normalizedTextKk: string;
  categoryKk: string;
  category:
    | 'Roads'
    | 'Street lighting'
    | 'Water supply'
    | 'Electricity'
    | 'Garbage'
    | 'Public transportation'
    | 'Environment'
    | 'Public safety'
    | 'Other infrastructure';
  department: DepartmentId;
  addressKk: string;
  district: string;
  urgency: 'Шұғыл' | 'Қалыпты';
  priority: ComplaintPriority;
  ttsReplyKk: string;
}

export async function parseKazakhVoiceComplaintWithAI(
  transcript: string
): Promise<KazakhVoice109AIOutput> {
  const ai = getGeminiClient();

  const systemInstruction = `You are a C2-level Kazakh linguistic & civic dispatch analyzer for Kyzylorda City 109 Service ("SyrCity / Qyzylorda Smart AI").
Understand:
- Literary Kazakh (әдеби тіл) and colloquial spoken Kazakh (ауызекі тіл);
- Syr region / Kyzylorda dialect expressions (e.g., "жаңбай тұр", "кеп қалды", "ойылып кеткен", "құбыр тесілді");
- Kazakh-Russian code-switching ("шала қазақша", e.g., "подвалдан су ағып жатыр", "во дворе мусор", "светофор істемейді", "свет жоқ", "яма бар");
- Numbers, house numbers, and Kyzylorda streets (Әйтеке би, Абай, Жібек жолы, Тәуелсіздік, Назарбаев, Қорқыт ата, Тоқмағамбетов, Сол жағалау, Ақмешіт, Тасбөгет, Шұғыла, Мерей).

CRITICAL ORTHOGRAPHY & GRAMMAR RULES:
1. Preserve and restore all Kazakh letters accurately: ә, ғ, қ, ң, ө, ұ, ү, һ, і.
2. Format addressKk cleanly in Kazakh (example: "Әйтеке би көшесі, 45-үй").
3. Determine urgency strictly as "Шұғыл" (urgent: leaks, power outage, fire, open manhole, blackout, road hazard) or "Қалыпты" (normal).
4. Write ttsReplyKk in natural, idiomatic, grammatically flawless literary Kazakh (never stiff translation-ese), matching the cadence:
   "Өтінішіңіз қабылданды. Санаты — <санат>. Мекенжайы — <мекенжай>. Жіберейін бе?"`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Тұрғынның дауыстық хабарламасы: "${transcript}"`,
    config: {
      systemInstruction,
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          normalizedTextKk: { type: Type.STRING },
          categoryKk: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: [
              'Roads',
              'Street lighting',
              'Water supply',
              'Electricity',
              'Garbage',
              'Public transportation',
              'Environment',
              'Public safety',
              'Other infrastructure',
            ],
          },
          department: {
            type: Type.STRING,
            enum: [
              'administration',
              'service_109',
              'emergency',
              'transport',
              'housing_municipal',
              'infrastructure',
            ],
          },
          addressKk: { type: Type.STRING },
          district: { type: Type.STRING },
          urgency: { type: Type.STRING, enum: ['Шұғыл', 'Қалыпты'] },
          priority: { type: Type.STRING, enum: ['critical', 'high', 'medium', 'low'] },
          ttsReplyKk: { type: Type.STRING },
        },
        required: [
          'normalizedTextKk',
          'categoryKk',
          'category',
          'department',
          'addressKk',
          'district',
          'urgency',
          'priority',
          'ttsReplyKk',
        ],
      },
    },
  });

  const text = (response.text ?? '{}').trim();
  return JSON.parse(text) as KazakhVoice109AIOutput;
}

