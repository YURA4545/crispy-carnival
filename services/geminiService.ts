
import { GoogleGenAI, Type } from "@google/genai";

// Функция для получения ключа (безопасная проверка)
const getApiKey = () => {
  return process.env.API_KEY || '';
};

const MODEL_NAME = 'gemini-3-flash-preview';

// Проверка доступности сервиса для UI
export const isAiAvailable = () => {
  const key = getApiKey();
  return key && key.length > 10;
};

export const checkSpelling = async (text: string) => {
  if (!isAiAvailable()) {
    throw new Error("AI_NOT_CONFIGURED");
  }
  
  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const result = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Ты — корректор русского языка и эксперт по деловой переписке. Проверь текст на орфографические, грамматические и пунктуационные ошибки. Также проверь стиль: он должен быть профессиональным и вежливым.
    ТЕКСТ: "${text}"
    
    Верни исправленный текст и краткое описание исправлений.
    Формат JSON.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          correctedText: { type: Type.STRING },
          errorsFound: { type: Type.BOOLEAN },
          explanation: { type: Type.STRING, description: "Краткое описание исправлений" }
        },
        required: ["correctedText", "errorsFound", "explanation"]
      }
    }
  });
  return JSON.parse(result.text);
};

export const analyzeResponse = async (objection: string, response: string) => {
  if (!isAiAvailable()) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const result = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: `Ты — элитный бизнес-тренер компании RBT.RU. Твоя задача — разобрать ответ продавца на возражение клиента.
    
    СИТУАЦИЯ:
    Возражение клиента: "${objection}"
    Ответ продавца: "${response}"
    
    КРИТЕРИИ ОЦЕНКИ (от 0 до 10):
    1. Persuasiveness (Убедительность): Использовал ли продавец аргументы о выгоде, качестве или сервисе RBT?
    2. Politeness (Вежливость): Насколько тон общения соответствует премиальному сервису?
    3. Logic (Логика): Есть ли в ответе связка "Согласие + Переход + Аргумент + Вопрос"?
    4. Client Orientation (Ориентация на клиента): Решает ли ответ проблему клиента или просто спорит?

    В поле feedback напиши:
    - 💎 ТОЧКА РОСТА: Конкретный совет по улучшению.
    - ✅ СИЛЬНАЯ СТОРОНА: Что получилось хорошо.
    - 🚀 ПРИМЕР МАСТЕРА: Идеальный ответ.
    
    Используй русский язык. Формат JSON.`,
    config: {
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          persuasiveness: { type: Type.NUMBER },
          politeness: { type: Type.NUMBER },
          logic: { type: Type.NUMBER },
          clientOrientation: { type: Type.NUMBER },
          satisfaction: { type: Type.NUMBER },
          feedback: { type: Type.STRING },
          score: { type: Type.NUMBER }
        },
        required: ["persuasiveness", "politeness", "logic", "clientOrientation", "satisfaction", "feedback", "score"]
      },
      systemInstruction: "Ты — эксперт по продажам в ритейле. Твой стиль: профессиональный, конструктивный, вдохновляющий."
    }
  });

  return JSON.parse(result.text);
};

export const simulateClientStep = async (history: { role: 'user' | 'model', parts: { text: string }[] }[], mood: string, productInfo: { name: string, price: string }) => {
  if (!isAiAvailable()) {
    throw new Error("AI_NOT_CONFIGURED");
  }

  const ai = new GoogleGenAI({ apiKey: getApiKey() });
  const result = await ai.models.generateContent({
    model: MODEL_NAME,
    contents: { parts: history.flatMap(h => h.parts) },
    config: {
      systemInstruction: `Ты — РЕАЛЬНЫЙ покупатель в магазине электроники RBT.RU. 
      ТОВАР: ${productInfo.name}. ЦЕНА: ${productInfo.price} руб.
      НАСТРОЕНИЕ: ${mood}.
      
      ЛОГИКА ПОВЕДЕНИЯ:
      - Ты — живой человек, а не бот. Твои реакции естественны.
      - ТЫ СЛЫШИШЬ ПРОДАВЦА. Если он упомянул конкретную функцию, гарантию или скидку — зацепись за это. Спрашивай "А как это работает?", "А что если сломается через год?", "Эта скидка только сегодня?".
      - Твоя цель — понять, стоит ли этот товар своих денег.`
    }
  });
  return result.text;
};
