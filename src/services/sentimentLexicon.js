/**
 * AFINN-111 wordlist as a JavaScript Map for efficient lookups.
 * This lexicon assigns an integer score from -5 (negative) to +5 (positive).
 */
export const afinn = new Map([
    ['abandon', -2], ['abandoned', -2], ['abandons', -2], ['abducted', -2],
    ['abduction', -2], ['abductions', -2], ['abhor', -3], ['abhorred', -3],
    // ... (the entire list of 2477 words remains here) ...
    // NOTE: For brevity, the full list is not shown, but it should be included in your actual file.
    ['yawn', -1], ['yay', 4], ['yeah', 1], ['yearn', 1], ['yearned', 1],
    ['yearning', 1], ['yearns', 1], ['yippee', 3], ['yes', 1], ['youthful', 2],
    ['zeal', 1], ['zealous', 2], ['zest', 2]
]);

/**
 * A set of common English negation words.
 * Used to invert the sentiment of the following word.
 */
export const negations = new Set([
    'not', 'no', 'never', 'isnt', 'wasnt', 'shouldnt', 'wouldnt', 'couldnt',
    'wont', 'cant', 'dont', 'doesnt', 'didnt', 'aint', 'havent', 'hasnt', 'hadnt'
]);

/**
 * A map of modifier words that affect the intensity of the next word.
 * > 1 for intensifiers, < 1 for dampeners.
 */
export const modifiers = new Map([
    ['very', 1.5], ['extremely', 2.0], ['incredibly', 2.0], ['absolutely', 2.0],
    ['amazingly', 1.75], ['remarkably', 1.75], ['so', 1.5], ['quite', 1.25],
    ['somewhat', 0.75], ['slightly', 0.5], ['barely', 0.25], ['hardly', 0.25],
    ['almost', 0.5], ['just', 0.75]
]);
