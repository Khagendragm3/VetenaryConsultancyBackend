import { GoogleGenAI, HarmCategory, HarmBlockThreshold } from "@google/genai";
import ApiError from "../utils/ApiError.js";

// --- CONFIGURATION ---

const genAI = new GoogleGenAI({ apiKey: process.env.GOOGLE_GEMINI_KEY });

// Configuration for generating JSON
const generationConfig = {
    responseMimeType: "application/json",
};

// Safety settings
const safetySettings = [
    {
        category: HarmCategory.HARM_CATEGORY_DANGEROUS_CONTENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
        category: HarmCategory.HARM_CATEGORY_HATE_SPEECH,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
        category: HarmCategory.HARM_CATEGORY_HARASSMENT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
    {
        category: HarmCategory.HARM_CATEGORY_SEXUALLY_EXPLICIT,
        threshold: HarmBlockThreshold.BLOCK_NONE,
    },
];

// --- HELPER FUNCTION FOR TEXT EXTRACTION ---
// This is the robust fix to avoid 'result.text is not a function' error.
const extractTextFromResponse = (result) => {
    if (
        result.candidates && 
        result.candidates[0] && 
        result.candidates[0].content && 
        result.candidates[0].content.parts && 
        result.candidates[0].content.parts[0] && 
        result.candidates[0].content.parts[0].text
    ) {
        return result.candidates[0].content.parts[0].text;
    }
    
    // Check if the prompt or response was blocked
    if (result.promptFeedback && result.promptFeedback.blockReason) {
        throw new Error(`AI response blocked: ${result.promptFeedback.blockReason}`);
    }
    
    throw new Error("AI service failed to generate a response or text content was missing.");
};

// --- FUNCTIONS ---

const getSpecialistRecommendation = async (symptomQuery) => {
    try {
        const specialists = ["Cardiology", "Dermatology", "Oncology", "Neurology", "Orthopedics", "General Practitioner", "Internal Medicine", "Radiology"];
        
        const prompt = `
        Analyze the following pet symptom description and determine the single most likely veterinary specialist needed.
        
        Respond with ONLY a JSON object in the format: {"specialist": "SPECIALIST_TYPE"}
        
        The specialist MUST be one of these exact values: ${JSON.stringify(specialists)}
        
        If no specific specialist fits, use "General Practitioner".
        
        Symptoms: "${symptomQuery}"
        `;

        const result = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            generationConfig,
            safetySettings,
        });

        const responseText = extractTextFromResponse(result);
        const parsed = JSON.parse(responseText);
        
        return parsed.specialist;

    } catch (error) {
        console.error("GEMINI API ERROR (getSpecialistRecommendation):", error);
        if (error instanceof ApiError) throw error;
        throw new ApiError(500, `Failed to get recommendation from AI service: ${error.message}`);
    }
};

const findSimilarCases = async (caseDescription, historicalRecords) => {
    if (!historicalRecords || historicalRecords.length === 0) {
        return [];
    }

    const historicalCasesText = historicalRecords.map((record, index) =>
        `Case ${index + 1} (ID: ${record._id}):\nDiagnosis: ${record.diagnosis}\nNotes: ${record.vetNotes}\nPrescription: ${record.prescription}\n---\n`
    ).join('');

    const prompt = `
    You are a veterinary medical expert. A vet is looking for cases similar to their current one.
    
    Current Case Description: "${caseDescription}"

    Analyze the following historical cases and return a JSON array ranking the top 3 most clinically relevant cases.
    For each case, provide its ID (use the ID from the text, e.g., "60b..."), its rank, and a brief justification.
    
    The response MUST be a valid JSON array of objects in this exact format:
    [
        {"caseId": "...", "justification": "...", "rank": 1},
        {"caseId": "...", "justification": "...", "rank": 2},
        {"caseId": "...", "justification": "...", "rank": 3}
    ]
    
    Do not include any text outside the JSON array.

    Historical Cases:\n${historicalCasesText}
    `;

    try {
        const result = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            generationConfig,
            safetySettings,
        });

        const textResponse = extractTextFromResponse(result);
        return JSON.parse(textResponse.trim());

    } catch (error) {
        console.error("GEMINI API Error (findSimilarCases):", error);
        if (error instanceof ApiError) throw error;
        throw new ApiError(500, `Failed to analyze cases with AI service: ${error.message}`);
    }
};

/**
 * Expands a user's natural language query into a bag of keywords for TF-IDF.
 */
const expandQuery = async (queryText) => {
    const prompt = `
    You are a veterinary medical thesaurus. Take the user's query and expand it into a list of related medical, species, and symptom keywords.
    Do not use stop words. Return only the space-separated keywords.
    
    Query: "my cat is throwing up"
    Response: "cat feline vomit vomiting nausea digestive gastric stomach illness sick"
    
    Query: "skin rash on my golden retriever"
    Response: "skin rash golden retriever dog canine dermatology dermatological itch scratching allergy allergic"
    
    Query: "${queryText}"
    Response:
    `;
    
    try {
        const result = await genAI.models.generateContent({
            model: "gemini-2.5-flash",
            contents: prompt,
            safetySettings,
        });
        
        const expandedQuery = extractTextFromResponse(result);
        return expandedQuery.trim();

    } catch (error) {
        console.error("GEMINI API Error (expandQuery):", error);
        return queryText; 
    }
};


export const geminiService = {
    getSpecialistRecommendation,
    findSimilarCases,
    expandQuery,
};