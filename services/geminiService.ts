
import { GoogleGenAI, Type } from "@google/genai";
import { ExtractionResult } from "../types";

export const extractPayslipData = async (base64Image: string): Promise<ExtractionResult | null> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-3-flash-preview',
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: 'image/png',
              data: base64Image.split(',')[1] || base64Image,
            },
          },
          {
            text: "Extract the salary components from this payslip. This is a 70% salary certificate. Find Basic Pay, DA (Dearness Allowance), and HRA. Return only JSON.",
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            basic: { type: Type.NUMBER },
            da: { type: Type.NUMBER },
            hra: { type: Type.NUMBER },
            employeeName: { type: Type.STRING },
            designation: { type: Type.STRING },
            joiningDate: { type: Type.STRING },
          },
          required: ["basic", "da"],
        },
      },
    });

    if (!response.text) return null;
    return JSON.parse(response.text.trim()) as ExtractionResult;
  } catch (error) {
    console.error("Gemini Extraction Error:", error);
    return null;
  }
};
