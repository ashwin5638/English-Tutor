/**
 * Build-time environment variables injected from LanguageTutorApp/.env via babel.config.js.
 */
export const ENV = {
  geminiApiKey: process.env.GEMINI_API_KEY || '',
  groqApiKey: process.env.GROQ_API_KEY || '',
  proxyUrl: process.env.TUTOR_PROXY_URL || '',
};
