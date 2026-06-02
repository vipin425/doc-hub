
import { GoogleGenAI, Type } from "@google/genai";
import { Customer, OfferSuggestion, Purchase, LabReport, Lead } from "../types";
import { getSettings } from "./storageService";

const MODEL_NAME = 'gemini-3-flash-preview';
const ACCURACY_MODEL = 'gemini-3-pro-preview'; 

const getAIClient = () => {
  return new GoogleGenAI({ apiKey: process.env.API_KEY });
};

const sanitizeJSON = (text: string): string => {
    let clean = text.trim();
    if (clean.startsWith('```')) {
        clean = clean.replace(/^```(json)?\n?/, '').replace(/\n?```$/, '');
    }
    return clean;
};

/**
 * Generates a special offer for a customer who visits daily/frequently.
 */
export const generateDailyRepeatOffer = async (customer: Customer, frequency: number): Promise<string> => {
    const settings = getSettings();
    const prompt = `
      You are a loyalty expert for "${settings.shopName}" (${settings.businessType}).
      Patient: ${customer.name}.
      Fact: This patient has visited ${frequency} times in the last 7 days (Daily Repeat Patient).
      
      Task: Write a short, warm WhatsApp message offering them a "Frequency Reward". 
      Ideas: 
      - A special 5-day package discount.
      - A "Regular Patient" consultation pass.
      - A free health check for their next visit.
      - Just a warm "We love having you daily" care note.

      Rules: 
      - Keep it under 250 characters.
      - Make it feel exclusive and personal.
      - Return ONLY the message text.
    `;

    try {
        const ai = getAIClient();
        const response = await ai.models.generateContent({ model: MODEL_NAME, contents: prompt });
        return response.text || "Hello! We noticed you're a frequent visitor. Ask about our weekly care pass for special savings!";
    } catch (e) {
        return "Thank you for visiting us frequently! We appreciate your trust in our care.";
    }
};

/**
 * Analyzes health history to generate CRM tips and promotions.
 */
export const generateOfferSuggestions = async (customer: Customer, style: 'Professional' | 'Witty'): Promise<OfferSuggestion[]> => {
  const settings = getSettings();
  
  const clinicalHistory = customer.purchases
    .filter(p => p.diagnosis || p.advice)
    .slice(-3)
    .map(p => `Date: ${p.date}, Diagnosis: ${p.diagnosis}, Advice: ${p.advice}`)
    .join(' | ');

  const prompt = `
    You are a Practice Growth & Care Assistant for "${settings.shopName}".
    
    Patient Context:
    - Name: ${customer.name}
    - Medical History: ${customer.medicalHistory || 'None recorded'}
    - Recent Visits: ${clinicalHistory || 'No recent clinical visits'}
    
    Goal: Generate 4 personalized WhatsApp "Engagement Tips" for this specific patient.
    
    Categories to include:
    1. "care": A medical tip or health nudge based on their history.
    2. "promotion": An offer for a clinic service or package relevant to their condition.
    3. "reminder": A follow-up or check-up nudge.
    4. "tip": A general healthy living tip.

    Style: ${style}
    
    Return a JSON array of objects with keys: "title", "message", "type" (choose from 'care', 'promotion', 'reminder', 'tip').
  `;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              title: { type: Type.STRING },
              message: { type: Type.STRING },
              type: { type: Type.STRING }
            }
          }
        }
      }
    });
    return JSON.parse(sanitizeJSON(response.text || '[]'));
  } catch (error) { 
    console.error("AI Error:", error);
    return []; 
  }
};

export const refineClinicalNotes = async (text: string, type: 'complaints' | 'diagnosis' | 'advice'): Promise<string> => {
    const prompt = `
      You are a Medical Scribe AI. 
      Convert the following messy, shorthand, or voice-transcribed clinical ${type} into professional, clear, and structured medical language.
      Original Text: "${text}"
      Rules: Keep it concise, use standard medical terminology, return ONLY refined text.
    `;
    try {
        const ai = getAIClient();
        const response = await ai.models.generateContent({ model: MODEL_NAME, contents: prompt });
        return response.text || text;
    } catch (e) { return text; }
};

export const analyzeBillImage = async (base64Image: string): Promise<{ items: { name: string, price: number, quantity: number }[], total: number, summary: string, customerNotes?: string }> => {
  const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
  const settings = getSettings();
  const prompt = `Analyze this document/bill for ${settings.businessType || 'Clinic'}. Extract items, prices, total, and medical summary. Valid JSON.`;

  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: { parts: [{ inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } }, { text: prompt }] },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            items: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { name: { type: Type.STRING }, price: { type: Type.NUMBER }, quantity: { type: Type.NUMBER } } } },
            total: { type: Type.NUMBER },
            summary: { type: Type.STRING },
            customerNotes: { type: Type.STRING }
          }
        }
      }
    });
    return JSON.parse(sanitizeJSON(response.text || '{}'));
  } catch (error) { throw error; }
};

export const analyzeLabReport = async (base64Image: string): Promise<Omit<LabReport, 'id' | 'date'>> => {
    const cleanBase64 = base64Image.replace(/^data:image\/(png|jpeg|jpg);base64,/, "");
    const prompt = `Analyze Lab Report. Extract testName, result, units, status. Be extremely accurate with medical ranges. JSON only.`;
    try {
      const ai = getAIClient();
      const response = await ai.models.generateContent({
        model: ACCURACY_MODEL, 
        contents: { parts: [{ inlineData: { mimeType: 'image/jpeg', data: cleanBase64 } }, { text: prompt }] },
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summary: { type: Type.STRING },
              items: { type: Type.ARRAY, items: { type: Type.OBJECT, properties: { testName: { type: Type.STRING }, result: { type: Type.STRING }, units: { type: Type.STRING }, referenceRange: { type: Type.STRING }, status: { type: Type.STRING } } } }
            }
          }
        }
      });
      return JSON.parse(sanitizeJSON(response.text || '{}'));
    } catch (error) { throw error; }
  };

export const generateGeneralOfferSuggestions = async (topic: string, style: 'Professional' | 'Witty'): Promise<string[]> => {
  const settings = getSettings();
  const prompt = `Write 3 WhatsApp broadcast messages for patients. Topic: "${topic}". Style: ${style}. JSON array of strings.`;
  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: { type: Type.ARRAY, items: { type: Type.STRING } }
      }
    });
    return JSON.parse(sanitizeJSON(response.text || '[]'));
  } catch (error) { return []; }
};

export const generateDietPlan = async (customer: Customer, goal: string, preference: string, bmi: string): Promise<string> => {
    const prompt = `
      You are a Clinical Nutritionist AI.
      Patient: ${customer.name}. Goal: ${goal}. Preference: ${preference}. BMI: ${bmi}.
      
      Task: Create a 7-day personalized diet plan.
      Structure:
      - Introduction with daily calorie target and macro breakdown.
      - Day 1 to Day 7 sections.
      - For each day, provide specific meals for Breakfast, Mid-morning, Lunch, Evening Snack, and Dinner.
      
      CRITICAL FORMATTING RULES: 
      - NEVER use markdown tables (no '|' characters or dashed lines). 
      - USE clearly labeled headers and simple bullet points for each meal. 
      - Tables are completely forbidden because they are hard to read on phone screens.
      - Use a vertical list layout only.
      - Use standard markdown bolding for meal titles (e.g., **Breakfast**).
    `;
    try {
        const ai = getAIClient();
        const response = await ai.models.generateContent({ model: MODEL_NAME, contents: prompt });
        return response.text || "";
    } catch (e) { throw e; }
};

export const formatPrescription = async (rawText: string): Promise<string> => {
    const prompt = `Medical Assistant AI: Format this voice transcript into structured Markdown prescription: "${rawText}"`;
    try {
        const ai = getAIClient();
        const response = await ai.models.generateContent({ model: MODEL_NAME, contents: prompt });
        return response.text || rawText;
    } catch (e) { return rawText; }
};

export const generateReviewReply = async (reviewerName: string, rating: number, reviewText: string, shopName: string): Promise<string> => {
  const prompt = `Doctor response to Google review (${rating}/5). Reviewer: ${reviewerName}. Text: "${reviewText}".`;
  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({ model: MODEL_NAME, contents: prompt });
    return response.text || "";
  } catch (error) { return "Thank you!"; }
};

export const generateWinBackMessage = async (customerName: string, daysInactive: number, shopName: string): Promise<string> => {
    const prompt = `Write a caring patient recall message for ${customerName} (Inactive ${daysInactive} days). Clinic: ${shopName}.`;
    try {
        const ai = getAIClient();
        const response = await ai.models.generateContent({ model: MODEL_NAME, contents: prompt });
        return response.text || "";
    } catch (e) { return ""; }
};

export const findBusinessLeads = async (query: string): Promise<Lead[]> => {
  const prompt = `Search for 5 real business leads for: "${query}". JSON only.`;
  try {
    const ai = getAIClient();
    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              name: { type: Type.STRING },
              address: { type: Type.STRING },
              phone: { type: Type.STRING },
              website: { type: Type.STRING },
              rating: { type: Type.NUMBER }
            },
            required: ["name", "address"]
          }
        }
      }
    });
    return JSON.parse(sanitizeJSON(response.text || '[]'));
  } catch (error) { return []; }
};
