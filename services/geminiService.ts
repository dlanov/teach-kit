import { GoogleGenAI, Type, Schema, GenerateContentResponse } from '@google/genai';
import { FormState, GeneratedContent, ContentType } from '../types';
import { CONTENT_TYPE_LABELS } from '../constants';

const TEXT_MODEL_NAME = 'gemini-3-pro-preview';
const IMAGE_MODEL_NAME = 'gemini-2.5-flash-image';

// Helper for delay
const delay = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

// Helper for retry logic with exponential backoff
async function callWithRetry<T>(fn: () => Promise<T>, retries = 5, initialDelay = 5000): Promise<T> {
  let currentDelay = initialDelay;
  for (let i = 0; i < retries; i++) {
    try {
      return await fn();
    } catch (error: any) {
      // Extract error details safely
      const errorCode = error?.code || error?.error?.code || error?.status;
      const errorMessage = error?.message || error?.error?.message || JSON.stringify(error);
      
      const isRateLimit = errorCode === 429 || errorMessage.includes('429') || errorMessage.includes('quota') || errorMessage.includes('RESOURCE_EXHAUSTED');
      const isServerOverload = errorCode === 503;
      
      if ((isRateLimit || isServerOverload) && i < retries - 1) {
        console.warn(`API call failed with ${errorCode || 'error'}. Retrying in ${currentDelay}ms...`);
        await delay(currentDelay);
        currentDelay *= 2; // Exponential backoff
      } else {
        throw error;
      }
    }
  }
  throw new Error("Max retries exceeded");
}

// Helper to clean JSON string from Markdown formatting
const cleanResponseText = (text: string): string => {
  let cleaned = text.trim();
  // Remove markdown JSON code blocks
  if (cleaned.startsWith('```json')) {
    cleaned = cleaned.replace(/^```json\s*/, '').replace(/\s*```$/, '');
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.replace(/^```\s*/, '').replace(/\s*```$/, '');
  }
  return cleaned;
};

// Helper to generate a single image from a prompt
const generateImage = async (ai: GoogleGenAI, prompt: string): Promise<string | null> => {
  try {
    const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
      model: IMAGE_MODEL_NAME,
      contents: prompt,
    }));

    for (const candidate of response.candidates || []) {
      for (const part of candidate.content?.parts || []) {
        if (part.inlineData && part.inlineData.data) {
          return part.inlineData.data;
        }
      }
    }
    return null;
  } catch (error) {
    console.error("Failed to generate image for prompt:", prompt, error);
    return null;
  }
};

// Helper to construct prompt and call API for a subset of content types
const generateSubset = async (
  ai: GoogleGenAI, 
  formData: FormState, 
  targetTypes: ContentType[]
): Promise<any> => {
  if (targetTypes.length === 0) return {};

  const selectedLabels = targetTypes.map(t => CONTENT_TYPE_LABELS[t]);
  
  const includeQuiz = targetTypes.includes(ContentType.QUIZ);
  const quizRequirements = includeQuiz
    ? `QUIZ REQUIREMENTS:
- ${formData.quizConfig.multipleChoiceCount} multiple choice questions
- ${formData.quizConfig.shortAnswerCount} short answer questions
- ${formData.quizConfig.trueFalseCount} true/false questions
- Difficulty: ${formData.quizConfig.difficulty}`
    : '';

  const prompt = `
You are an expert educator creating teaching materials.

CONTEXT:
- Topic: ${formData.topic}
- Grade Level: ${formData.gradeLevel}
- Subject: ${formData.subject}
- Lesson Duration: ${formData.duration}
- Special Accommodations: ${formData.accommodations || 'None'}

TASK:
Generate the following materials with pedagogically sound structure:
${selectedLabels.map(label => `- ${label}`).join('\n')}

${quizRequirements}

CONSTRAINTS:
- Use age-appropriate language for ${formData.gradeLevel}
- Include differentiation strategies
- Provide complete answer keys with explanations
- Follow the exact output structure specified below
- Make content engaging and practical
- IMPORTANT: Return raw JSON only. Do not wrap in markdown code blocks.
- CRITICAL: Do NOT invent course names, course codes (e.g. 'Physics 101'), or university names. Use ONLY the provided Topic and Subject.

OUTPUT FORMAT:
Return a JSON object where each key corresponds to a requested content type.
The values must be strictly formatted Markdown strings.

${targetTypes.includes(ContentType.LESSON_PLAN) ? `1. LESSON PLAN OUTLINE ("lessonPlan")
Must include:
- Learning Objectives (3-5 bullet points using action verbs)
- Materials Needed
- Hook/Engagement Activity (1-2 paragraphs)
- Direct Instruction (Key points with teaching notes)
- Guided Practice (Example problems/activities)
- Independent Practice
- Assessment Strategy
- Closure/Recap
- Differentiation Strategies (Struggling & Advanced)` : ''}

${targetTypes.includes(ContentType.QUIZ) ? `2. PRACTICE QUESTIONS/QUIZ ("quiz")
Must include:
- Question Bank (MC, Short Answer, True/False) as requested.
- Answer Key Section with explanations.` : ''}

${targetTypes.includes(ContentType.STUDY_GUIDE) ? `3. STUDENT STUDY GUIDE ("studyGuide")
Must include:
- Key Vocabulary (Definitions)
- Main Concepts Summary
- Visual/Memory Aids (Mnemonics/Descriptions)
- Self-Check Questions
- Additional Resources` : ''}

${targetTypes.includes(ContentType.DISCUSSION) ? `4. DISCUSSION QUESTIONS ("discussion")
Must include:
- Lower-Order Thinking
- Higher-Order Thinking
- Socratic/Debate Prompts
- Include expected answer directions.` : ''}

${targetTypes.includes(ContentType.VISUALS) ? `5. VISUAL AIDS DESCRIPTION ("visuals")
Must include:
- Diagram Descriptions
- Purpose & Key Elements
- Suggested Colors/Layout
IMPORTANT: Also generate "visualPrompts" array in JSON with 3-5 detailed image generation prompts (50-100 words each) for these diagrams.` : ''}
`;

  const properties: Record<string, any> = {};
  
  if (targetTypes.includes(ContentType.LESSON_PLAN)) {
    properties.lessonPlan = { type: Type.STRING, description: "Markdown content for the lesson plan" };
  }
  if (targetTypes.includes(ContentType.QUIZ)) {
    properties.quiz = { type: Type.STRING, description: "Markdown content for the quiz and answer key" };
  }
  if (targetTypes.includes(ContentType.STUDY_GUIDE)) {
    properties.studyGuide = { type: Type.STRING, description: "Markdown content for the study guide" };
  }
  if (targetTypes.includes(ContentType.DISCUSSION)) {
    properties.discussion = { type: Type.STRING, description: "Markdown content for discussion questions" };
  }
  if (targetTypes.includes(ContentType.VISUALS)) {
    properties.visuals = { type: Type.STRING, description: "Markdown content for visual aids" };
    properties.visualPrompts = { 
      type: Type.ARRAY, 
      items: { type: Type.STRING },
      description: "List of 3-5 detailed image generation prompts for the visual aids. Each prompt must be 50-100 words."
    };
  }

  const schema: Schema = {
    type: Type.OBJECT,
    properties: properties
  };

  const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
    model: TEXT_MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature: 0.4,
    }
  }));

  let text = response.text;
  
  // Robust fallback for text extraction
  if (!text && response.candidates && response.candidates.length > 0) {
    const parts = response.candidates[0].content?.parts;
    if (parts && parts.length > 0) {
      text = parts[0].text;
    }
  }

  if (!text) {
    const finishReason = response.candidates?.[0]?.finishReason;
    if (finishReason === 'STOP') {
      // If valid stop but empty text, return empty object to prevent crash
      console.warn("Model finished with STOP but returned empty text. Returning empty subset.");
      return {};
    }
    if (finishReason) {
      throw new Error(`Content generation stopped due to: ${finishReason}. Please try a different topic or simplified request.`);
    }
    throw new Error("No content generated for subset. The model returned an empty response.");
  }

  try {
    const cleanedText = cleanResponseText(text);
    return JSON.parse(cleanedText);
  } catch (e) {
    console.error("Failed to parse JSON response:", text);
    throw new Error("Failed to parse generated content. The model output was not valid JSON.");
  }
};

export const generateMaterials = async (formData: FormState): Promise<Partial<GeneratedContent>> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error('API Key is missing');

  const ai = new GoogleGenAI({ apiKey });

  try {
    // We execute these in parallel but with a LARGER stagger to avoid rate limits (429)
    const promises = formData.selectedContentTypes.map(async (type, index) => {
      await delay(index * 1500); // Increased stagger to 1.5s
      return generateSubset(ai, formData, [type]);
    });

    const results = await Promise.all(promises);
    
    // Merge results
    const mergedResults = Object.assign({}, ...results);

    // Handle Image Generation
    if (mergedResults.visualPrompts && Array.isArray(mergedResults.visualPrompts) && mergedResults.visualPrompts.length > 0) {
      const prompts = mergedResults.visualPrompts.slice(0, 5);
      
      const imagePromises = prompts.map(async (p: string, index: number) => {
        await delay(index * 2000 + 3000); // Wait 3s then stagger 2s for images
        return generateImage(ai, p);
      });
      
      const images = await Promise.all(imagePromises);
      mergedResults.generatedImages = images;
    }

    return mergedResults;

  } catch (error) {
    console.error("Gemini Generation Error:", error);
    throw error;
  }
};

export const refineMaterials = async (
  currentContent: Partial<GeneratedContent>,
  instruction: string
): Promise<Partial<GeneratedContent>> => {
  const apiKey = process.env.API_KEY;
  if (!apiKey) throw new Error('API Key is missing');

  const ai = new GoogleGenAI({ apiKey });

  const prompt = `
    You are an expert educator. I have existing teaching materials and I need to refine them based on a specific request.

    CURRENT MATERIALS (JSON):
    ${JSON.stringify({
      lessonPlan: currentContent.lessonPlan,
      quiz: currentContent.quiz,
      studyGuide: currentContent.studyGuide,
      discussion: currentContent.discussion,
      visuals: currentContent.visuals
    })}

    REFINEMENT INSTRUCTION:
    "${instruction}"

    TASK:
    Update the materials to reflect the instruction. Keep the same JSON structure. Only update the relevant fields. 
    Ensure the tone and pedagogical value remain high.
    Return raw JSON only.
  `;

    const schema: Schema = {
    type: Type.OBJECT,
    properties: {
      lessonPlan: { type: Type.STRING },
      quiz: { type: Type.STRING },
      studyGuide: { type: Type.STRING },
      discussion: { type: Type.STRING },
      visuals: { type: Type.STRING }
    }
  };

  const response = await callWithRetry<GenerateContentResponse>(() => ai.models.generateContent({
    model: TEXT_MODEL_NAME,
    contents: prompt,
    config: {
      responseMimeType: "application/json",
      responseSchema: schema,
      temperature: 0.5,
    }
  }));

  if (!response.text) throw new Error("No content generated");
  
  try {
    const cleanedText = cleanResponseText(response.text);
    return JSON.parse(cleanedText);
  } catch (e) {
    console.error("Failed to parse refinement JSON:", response.text);
    throw new Error("Failed to refine content. Please try again.");
  }
};
