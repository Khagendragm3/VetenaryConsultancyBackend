import { VetProfile } from "../models/vetProfile.model.js";
import { Pet } from "../models/pet.model.js";
import { KnowledgeBaseStat } from "../models/knowledgeBaseStat.model.js";
import { geminiService } from "./gemini.service.js";
import ApiError from "../utils/ApiError.js";
import { User } from "../models/user.model.js"; // --- NEW IMPORT ---

// =========================================
// 🔬 CORE MATHEMATICAL FUNCTIONS
// =========================================

// (tokenize, calculateTF, calculateIDF, vectorize, calculateCosineSimilarity...
// ...all remain unchanged)
const stopWords = new Set([
    'i', 'me', 'my', 'myself', 'we', 'our', 'ours', 'ourselves', 'you', 'your', 'yours',
    'he', 'him', 'his', 'himself', 'she', 'her', 'hers', 'herself', 'it', 'its', 'itself',
    'they', 'them', 'their', 'theirs', 'themselves', 'what', 'which', 'who', 'whom',
    'this', 'that', 'these', 'those', 'am', 'is', 'are', 'was', 'were', 'be', 'been',
    'being', 'have', 'has', 'had', 'having', 'do', 'does', 'did', 'doing', 'a', 'an',
    'the', 'and', 'but', 'if', 'or', 'because', 'as', 'until', 'while', 'of', 'at',
    'by', 'for', 'with', 'about', 'against', 'between', 'into', 'through', 'during',
    'before', 'after', 'above', 'below', 'to', 'from', 'up', 'down', 'in', 'out',
    'on', 'off', 'over', 'under', 'again', 'further', 'then', 'once', 'here', 'there',
    'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
    'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
    'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now' 
]);

const tokenize = (text) => {
    return (text || "")
        .toLowerCase()
        .split(/\W+/)
        .filter(token => token.length > 2 && !stopWords.has(token));
};

const calculateTF = (tokens) => {
    const tf = new Map();
    tokens.forEach(token => tf.set(token, (tf.get(token) || 0) + 1));
    return tf;
};

const calculateIDF = (corpus) => {
    const idf = new Map();
    const N = corpus.length;
    const docTermCounts = new Map();

    corpus.forEach(doc => {
        const uniqueTermsInDoc = new Set(doc.tokens);
        uniqueTermsInDoc.forEach(term => {
            docTermCounts.set(term, (docTermCounts.get(term) || 0) + 1);
        });
    });

    docTermCounts.forEach((count, term) => {
        idf.set(term, Math.log10(N / count));
    });

    return idf;
};

const vectorize = (tf, idf) => {
    const vector = new Map();
    tf.forEach((freq, term) => {
        if (idf.has(term)) {
            vector.set(term, freq * idf.get(term));
        }
    });
    return vector;
};

const calculateCosineSimilarity = (vec1, vec2) => {
    let dotProduct = 0;
    let mag1 = 0;
    let mag2 = 0;

    vec1.forEach((v1, key) => {
        const v2 = vec2.get(key) || 0;
        dotProduct += v1 * v2;
        mag1 += v1 * v1;
    });

    vec2.forEach(v2 => {
        mag2 += v2 * v2;
    });

    if (mag1 === 0 || mag2 === 0) return 0;
    return dotProduct / (Math.sqrt(mag1) * Math.sqrt(mag2));
};


// =========================================
// 🏆 HYBRID SCORING FUNCTIONS
// =========================================

const calculateReputation = (ratingAverage, ratingCount) => {
    const C = 10; 
    const M = 3.5; 
    const v = ratingCount || 0;
    const R = ratingAverage || 0;
    const score = ((v / (v + C)) * R) + ((C / (v + C)) * M);
    return (score - 1) / 4; 
};

const calculateExperience = (experienceYears) => {
    const MAX_EXP_YEARS = 20;
    return Math.min((experienceYears || 0) / MAX_EXP_YEARS, 1);
};

const calculateEducation = (educationArray) => {
    if (!educationArray || educationArray.length === 0) {
        return 0;
    }
    let score = 0.3; 
    const hasDVM = educationArray.some(edu =>
        edu.degree && edu.degree.toLowerCase().includes('dvm')
    );
    if (hasDVM) {
        score += 0.7; 
    }
    return Math.min(score, 1.0);
};

// --- NEW HELPER FUNCTION ---
/**
 * Calculates a location score.
 * This is a VERY basic implementation. We can improve this later
 * with city/state matching or real distance calculation.
 */
const calculateLocationScore = (userAddress, vetAddress) => {
    if (!userAddress || !vetAddress) {
        return 0.5; // Neutral score if data is missing
    }
    
    // Simple logic: check if the user's address string is found anywhere
    // in the vet's address string (e.g., matching "Kathmandu").
    // This is naive but a good starting point.
    const userCity = userAddress.toLowerCase().split(',')[0].trim(); // e.g., "Kathmandu"
    const vetCity = vetAddress.toLowerCase();

    if (vetCity.includes(userCity)) {
        return 1.0; // Perfect match
    } else {
        return 0.1; // Poor match (different city)
    }
};
// --- END ---


// --- UPDATED FUNCTION ---
const calculateHybridScore = (vet, relevanceScore, userPetSpecies, preScores, locationScore) => {
    const relevance = relevanceScore; 
    const { reputation, experience, education } = preScores;
    
    // --- UPDATED WEIGHTS to include location ---
    const weights = {
        relevance: 0.40,  // Reduced to make room
        reputation: 0.25, 
        location: 0.20,   // Added location
        experience: 0.10, 
        education: 0.05   // Reduced
    };

    let finalScore =
        (relevance * weights.relevance) +
        (reputation * weights.reputation) +
        (locationScore * weights.location) + // --- ADDED ---
        (experience * weights.experience) +
        (education * weights.education);

    let personalizationFactor = 1.0;
    const vetSpecializations = new Set((vet.specializations || []).map(s => s.toLowerCase()));

    if (userPetSpecies.size > 0 && vetSpecializations.size > 0) {
        const isMatch = (vet.specializations || []).some(spec =>
            userPetSpecies.has(spec.toLowerCase())
        );
        
        if (isMatch) {
            personalizationFactor = 1.2; 
        } else {
            personalizationFactor = 0.7; 
        }
    }
    
    // --- SECOND BOOST: Check against new speciesTreated field ---
    // This rewards vets who explicitly treat the user's pet species
    const vetSpecies = new Set((vet.speciesTreated || []).map(s => s.toLowerCase()));
    if (userPetSpecies.size > 0 && vetSpecies.size > 0) {
        const isSpeciesMatch = Array.from(userPetSpecies).some(petSpec => vetSpecies.has(petSpec));
        if (isSpeciesMatch) {
            personalizationFactor = 1.25; // Even stronger boost
        }
    }

    finalScore *= personalizationFactor;

    return {
        score: finalScore,
        debug: {
            relevance: relevance.toFixed(3),
            reputation: reputation.toFixed(3),
            location: locationScore.toFixed(3), // --- ADDED ---
            experience: experience.toFixed(3),
            education: education.toFixed(3),
            boost: personalizationFactor.toFixed(2) + 'x',
            final: finalScore.toFixed(3)
        }
    };
};
// --- END ---

// =========================================
// 🚀 EXPORT ALL MATH FUNCTIONS
// =========================================

export const recommendationMath = {
    tokenize,
    calculateTF,
    calculateIDF,
    vectorize,
    calculateCosineSimilarity,
    calculateReputation,
    calculateExperience,
    calculateEducation,
    calculateLocationScore // --- ADDED ---
};


// =========================================
// 🧠 MAIN RECOMMENDATION LOGIC (REFACTORED & FAST)
// =========================================

const getGlobalIDF = async () => {
    try {
        const idfDoc = await KnowledgeBaseStat.findOne({ name: "globalIDF" });
        if (!idfDoc) {
            console.error("CRITICAL: Global IDF map not found. Please run the knowledge base build.");
            throw new ApiError(500, "Knowledge base is not initialized.");
        }
        return new Map(Object.entries(idfDoc.data));
    } catch (error) {
        throw new ApiError(500, "Failed to fetch knowledge base stats.");
    }
};

const getUserPetSpecies = async (userId) => {
    if (!userId) return new Set();
    try {
        const species = await Pet.find({ owner: userId }).distinct('species');
        return new Set(species.map(s => s.toLowerCase()));
    } catch (error) {
        console.error("Failed to fetch user pets for personalization:", error);
        return new Set();
    }
};

// --- UPDATED FUNCTION ---
const recommendVets = async (queryText, userId) => {
    if (!queryText) return [];

    // --- 1. FETCH ASYNC DATA IN PARALLEL ---
    const [globalIDF, userPetSpecies, allVets, currentUser] = await Promise.all([
        getGlobalIDF(),
        getUserPetSpecies(userId),
        VetProfile.find({ isVerified: true })
            .populate("user", "fullName email avatar")
            .lean(),
        // --- ADDED ---
        userId ? User.findById(userId).select("address").lean() : Promise.resolve(null)
    ]);

    if (allVets.length === 0) return [];

    // --- 2. AI QUERY EXPANSION (FAST) ---
    const expandedQuery = await geminiService.expandQuery(queryText);
    
    console.log("-----------------------------------------");
    console.log(`[DEBUG] Original Query: ${queryText}`);
    console.log(`[DEBUG] AI Expanded Query: ${expandedQuery}`); 

    // --- 3. PROCESS QUERY VECTOR (FAST) ---
    const queryTokens = tokenize(expandedQuery);
    const queryTF = calculateTF(queryTokens);
    const queryVector = vectorize(queryTF, globalIDF);
    
    console.log(`[DEBUG] Query Tokens Count (post-tokenize): ${queryTokens.length}`);
    console.log(`[DEBUG] Global IDF Map Size: ${globalIDF.size}`);
    console.log(`[DEBUG] Query Vector Size (Unique Terms): ${queryVector.size}`);

    if (queryVector.size === 0) {
        console.log("[DEBUG] ERROR: Query Vector is empty. This means zero expanded query terms matched terms in the Global IDF map.");
        console.log("ACTION REQUIRED: You must run the knowledge base builder (`knowledgeBaseService.buildKnowledgeBase()`) to populate the Global IDF map with vet knowledge.");
        return [];
    }

    // --- 4. CALCULATE SCORES FOR ALL VETS (FAST) ---
    const scoredVets = allVets.map(vet => {
        const vetVector = new Map(Object.entries(vet.knowledgeVector || {}));
        const preScores = vet.preCalculatedScores;

        const relevance = calculateCosineSimilarity(queryVector, vetVector);

        // --- NEW: Calculate Location Score ---
        const locationScore = calculateLocationScore(
            currentUser?.address, 
            vet.clinicAddress
        );

        const { score, debug } = calculateHybridScore(
            vet, 
            relevance, 
            userPetSpecies, 
            preScores,
            locationScore // Pass the new score
        );
        
        return {
            vet: vet,
            score: score,
            debug: debug
        };
    });

    // --- 5. SORT AND RETURN ---
    const finalResults = scoredVets
        .filter(item => item.score > 0.01) 
        .sort((a, b) => b.score - a.score); 
    
    console.log("--- Top 5 Results (for debugging) ---");
    console.log(finalResults.slice(0, 5).map(v => ({ 
        name: v.vet.user.fullName, 
        score: v.score.toFixed(3),
        relevance: v.debug.relevance, 
        location: v.debug.location, // --- ADDED ---
        boost: v.debug.boost
    })));

    console.log("-----------------------------------------");

    return finalResults.map(item => item.vet);
};


export const recommendationService = {
    recommendVets,
};