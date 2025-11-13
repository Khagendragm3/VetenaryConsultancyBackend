import { VetProfile } from "../models/vetProfile.model.js";
import { MedicalRecord } from "../models/medicalRecord.model.js";
import { KnowledgeBaseStat } from "../models/knowledgeBaseStat.model.js";
// We will import the math functions from the refactored recommendation service
import { recommendationMath } from "./recommendation.service.js"; 

/**
 * This service is responsible for all heavy, asynchronous background tasks
 * related to building and maintaining the recommendation knowledge base.
 * It should be run on a schedule (e.g., nightly cron job).
 */

const buildKnowledgeBase = async () => {
    console.log("Starting knowledge base build...");

    // 1. --- DATA FETCHING ---
    const [allVets, allRecords] = await Promise.all([
        VetProfile.find({ isVerified: true }).lean(),
        MedicalRecord.find({}).lean()
    ]);

    if (allVets.length === 0) {
        console.log("No verified vets found. Aborting build.");
        return;
    }
    console.log(`Fetched ${allVets.length} vets and ${allRecords.length} medical records.`);

    // 2. --- BUILD VET KNOWLEDGE DOCUMENTS ---
    const vetDocumentMap = new Map();
    allVets.forEach(vet => {
        // CRITICAL FIX: Add species treated to the corpus, giving it high weight
        // ASSUMPTION: VetProfile has a 'speciesTreated' field (array of strings)
        const speciesText = (vet.speciesTreated || []).join(' '); 

        const baseText = `
            ${speciesText} ${speciesText} ${speciesText} ${speciesText} 
            ${(vet.specializations || []).join(' ')} 
            ${(vet.specializations || []).join(' ')} 
            ${(vet.specializations || []).join(' ')} 
            ${vet.bio || ''}
        `;
        vetDocumentMap.set(vet._id.toString(), baseText);
    });

    allRecords.forEach(record => {
        if (record.vet && vetDocumentMap.has(record.vet.toString())) {
            const vetId = record.vet.toString();
            const existingText = vetDocumentMap.get(vetId);
            const recordText = `
                ${record.diagnosis || ''} 
                ${record.vetNotes || ''} 
                ${record.prescription || ''}
            `;
            vetDocumentMap.set(vetId, existingText + recordText);
        }
    });

    // 3. --- PREPARE CORPUS FOR TF-IDF ---
    const corpus = allVets.map(vet => {
        const vetId = vet._id.toString();
        const fullVetDocument = vetDocumentMap.get(vetId) || "";
        const tokens = recommendationMath.tokenize(fullVetDocument);
        return { 
            id: vetId, 
            tokens, 
            tf: recommendationMath.calculateTF(tokens), 
            originalDoc: vet 
        };
    });
    
    // Check if the corpus has valid terms
    const totalTermsInCorpus = corpus.reduce((acc, doc) => acc + doc.tokens.length, 0);
    console.log(`Total unique terms collected for corpus: ${totalTermsInCorpus}`);

    // 4. --- CALCULATE AND SAVE GLOBAL IDF ---
    const globalIDF = recommendationMath.calculateIDF(corpus);
    
    // Convert Map to plain object for MongoDB
    const idfData = Object.fromEntries(globalIDF);
    
    await KnowledgeBaseStat.findOneAndUpdate(
        { name: "globalIDF" },
        { $set: { data: idfData } },
        { upsert: true, new: true }
    );
    console.log(`Global IDF map calculated and saved with ${globalIDF.size} terms.`);

    // 5. --- CALCULATE & SAVE VECTORS + SCORES FOR EACH VET ---
    let updatedCount = 0;
    const updatePromises = corpus.map(doc => {
        const vet = doc.originalDoc;

        // A. Calculate TF-IDF Vector
        const vector = recommendationMath.vectorize(doc.tf, globalIDF);
        const knowledgeVector = Object.fromEntries(vector); // Convert Map to plain object

        // B. Calculate Heuristic Scores
        const preCalculatedScores = {
            reputation: recommendationMath.calculateReputation(vet.rating?.average, vet.rating?.count),
            experience: recommendationMath.calculateExperience(vet.experienceYears),
            education: recommendationMath.calculateEducation(vet.education),
        };

        // C. Save to database
        return VetProfile.updateOne(
            { _id: vet._id },
            { $set: { knowledgeVector, preCalculatedScores } }
        ).then(() => updatedCount++);
    });

    await Promise.all(updatePromises);
    console.log(`Knowledge base build complete. ${updatedCount} vet profiles updated.`);
};

export const knowledgeBaseService = {
    buildKnowledgeBase,
};