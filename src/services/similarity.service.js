import { MedicalRecord } from "../models/medicalRecord.model.js";

// --- Helper Functions for Manual Implementation ---

/**
 * Tokenizes text into an array of words, converting to lowercase.
 * @param {string} text - The input string.
 * @returns {string[]} An array of words.
 */
const tokenize = (text) => text.toLowerCase().split(/\W+/).filter(token => token.length > 0);

/**
 * Calculates Term Frequency (TF) for each word in a document.
 * @param {string[]} tokens - An array of words from a document.
 * @returns {Map<string, number>} A map of word to its frequency.
 */
const calculateTF = (tokens) => {
    const termFrequencies = new Map();
    tokens.forEach(token => {
        termFrequencies.set(token, (termFrequencies.get(token) || 0) + 1);
    });
    return termFrequencies;
};

/**
 * Implements the Cosine Similarity formula between two vectors (maps).
 * @param {Map<string, number>} vec1 - The first TF-IDF vector.
 * @param {Map<string, number>} vec2 - The second TF-IDF vector.
 * @returns {number} The cosine similarity score (0 to 1).
 */
const calculateCosineSimilarity = (vec1, vec2) => {
    let dotProduct = 0;
    let magnitude1 = 0;
    let magnitude2 = 0;

    const allKeys = new Set([...vec1.keys(), ...vec2.keys()]);

    allKeys.forEach(key => {
        const val1 = vec1.get(key) || 0;
        const val2 = vec2.get(key) || 0;
        dotProduct += val1 * val2;
    });

    vec1.forEach(value => magnitude1 += value * value);
    vec2.forEach(value => magnitude2 += value * value);

    magnitude1 = Math.sqrt(magnitude1);
    magnitude2 = Math.sqrt(magnitude2);

    if (magnitude1 === 0 || magnitude2 === 0) {
        return 0; // Avoid division by zero
    }

    return dotProduct / (magnitude1 * magnitude2);
};


// --- Main Service Function ---

/**
 * Finds medical records similar to a given record using manually implemented TF-IDF and Cosine Similarity.
 * @param {string} targetRecordId - The ID of the record to find similarities for.
 * @returns {Promise<Array>} A ranked list of similar records with their similarity scores.
 */
const findSimilarRecords = async (targetRecordId) => {
    const allRecords = await MedicalRecord.find({}).lean();
    if (allRecords.length < 2) return [];

    const documents = allRecords.map(record => ({
        id: record._id.toString(),
        text: (record.diagnosis || "") + " " + (record.vetNotes || ""),
    }));

    // 1. Calculate TF for all documents
    const termFrequencies = documents.map(doc => ({
        id: doc.id,
        tf: calculateTF(tokenize(doc.text)),
    }));

    // 2. Calculate IDF for all terms in the vocabulary
    const docCount = documents.length;
    const idf = new Map();
    const allTerms = new Set();
    termFrequencies.forEach(({ tf }) => {
        tf.forEach((_, term) => allTerms.add(term));
    });

    allTerms.forEach(term => {
        const docsWithTerm = termFrequencies.filter(({ tf }) => tf.has(term)).length;
        idf.set(term, Math.log10(docCount / (1 + docsWithTerm)));
    });

    // 3. Calculate TF-IDF vectors for all documents
    const tfidfVectors = termFrequencies.map(({ id, tf }) => {
        const vector = new Map();
        tf.forEach((frequency, term) => {
            vector.set(term, frequency * idf.get(term));
        });
        return { id, vector };
    });

    // 4. Find the target vector and compare it with all others
    const target = tfidfVectors.find(v => v.id === targetRecordId);
    if (!target) return [];

    const similarRecords = [];
    tfidfVectors.forEach(item => {
        if (item.id !== targetRecordId) {
            const similarity = calculateCosineSimilarity(target.vector, item.vector);
            if (similarity > 0.1) { // Similarity threshold
                const originalRecord = allRecords.find(r => r._id.toString() === item.id);
                similarRecords.push({ record: originalRecord, similarity });
            }
        }
    });

    // 5. Sort and return top results
    similarRecords.sort((a, b) => b.similarity - a.similarity);
    return similarRecords.slice(0, 5);
};


export const similarityService = {
    findSimilarRecords,
};