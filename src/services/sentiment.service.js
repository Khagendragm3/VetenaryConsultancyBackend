import { afinn, negations, modifiers } from './sentimentLexicon.js';

/**
 * Analyzes the sentiment of a given text using an improved AFINN-based approach
 * that handles negations and modifiers.
 * @param {string} text - The review comment to analyze.
 * @returns {{score: number, sentiment: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL'}}
 */
const analyzeTextSentiment = (text) => {
    if (!text || typeof text !== 'string') {
        return { score: 0, sentiment: 'NEUTRAL' };
    }

    // 1. Tokenize the input text into an array of words
    const tokens = text.toLowerCase().replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g,"").split(/\s+/);
    let score = 0;
    
    // 2. Iterate through tokens to calculate the score
    for (let i = 0; i < tokens.length; i++) {
        const token = tokens[i];
        if (!afinn.has(token)) continue; // Skip words not in our lexicon

        let wordScore = afinn.get(token);
        
        // --- IMPROVEMENT: Check for modifiers and negations in the PREVIOUS token ---
        if (i > 0) {
            const prevToken = tokens[i - 1];
            
            if (negations.has(prevToken)) {
                // Invert the score if the previous word was a negation
                wordScore *= -1;
            } else if (modifiers.has(prevToken)) {
                // Apply the modifier's weight to the score
                wordScore *= modifiers.get(prevToken);
            }
        }
        
        score += wordScore;
    }

    // 3. Normalize the score based on the number of words to get an average sentiment
    // This prevents longer texts from automatically having extreme scores.
    const normalizedScore = score / Math.sqrt(tokens.length) || 0;
    
    // 4. Classify the sentiment based on the final score
    let sentiment = 'NEUTRAL';
    if (normalizedScore >= 1) {
        sentiment = 'POSITIVE';
    } else if (normalizedScore <= -1) {
        sentiment = 'NEGATIVE';
    }

    return { 
        score: parseFloat(normalizedScore.toFixed(2)), // Return a clean, rounded score
        sentiment 
    };
};

export const sentimentService = {
    analyzeTextSentiment,
};
