import mongoose, { Schema } from "mongoose";

/**
 * This schema stores global statistics for the knowledge base,
 * primarily the Inverse Document Frequency (IDF) map.
 * This prevents us from recalculating it on every search.
 */
const knowledgeBaseStatSchema = new Schema({
  /**
   * A unique name for the statistic. We will only have one doc
   * with the name "globalIDF".
   */
  name: {
    type: String,
    required: true,
    unique: true,
    index: true,
  },

  /**
   * The map data. For IDF, this will look like:
   * { "canine": 2.302, "cough": 4.12, "vomit": 3.8... }
   */
  data: {
    type: Map,
    of: Number,
    required: true,
  },
}, { timestamps: true });

export const KnowledgeBaseStat = mongoose.model("KnowledgeBaseStat", knowledgeBaseStatSchema);