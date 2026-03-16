import { action } from "./_generated/server";
import { v } from "convex/values";
import OpenAI from "openai";

const openai = new OpenAI({
  baseURL: process.env.CONVEX_OPENAI_BASE_URL,
  apiKey: process.env.CONVEX_OPENAI_API_KEY,
});

export const analyzeImageBase64 = action({
  args: {
    imageBase64: v.string(),
  },
  handler: async (ctx, args) => {
    const response = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: `You are a strict data validation bot for Civic Connect. Users upload images of civic problems (potholes, garbage, broken streetlights, water leaks, etc.). Your job is to:
1. Determine if the image actually depicts a legitimate civic issue. Reject selfies, screenshots, memes, or completely unrelated pictures.
2. If valid, classify it into exactly one of these categories: "Pothole", "Garbage", "Streetlight", "Water Leak", "Other".
3. Write a short title and a descriptive summary based strictly on visual evidence.
4. Output strictly in valid JSON.`
        },
        {
          role: "user",
          content: [
            {
              type: "text",
              text: `Analyze this image and return a JSON object with this exact structure:
{
  "isValid": boolean,
  "reasoning": string (if isValid is false, explain why this is rejected. If true, leave empty),
  "category": string (must be exactly one of the known categories),
  "title": string (suggested brief title),
  "description": string (detailed visual description of the problem)
}`
            },
            {
              type: "image_url",
              image_url: {
                url: args.imageBase64,
                detail: "low"
              }
            }
          ]
        }
      ],
      response_format: { type: "json_object" },
      max_tokens: 300,
      temperature: 0.1,
    });

    const content = response.choices[0].message.content;
    if (!content) throw new Error("Failed to get response from AI");
    
    try {
      return JSON.parse(content);
    } catch (e) {
      throw new Error("AI returned invalid JSON: " + content);
    }
  }
});
