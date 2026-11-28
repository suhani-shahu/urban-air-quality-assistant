import { GoogleGenAI } from '@google/genai'
import { SYSTEM_INSTRUCTION, noteJsonSchema } from './note.js'

const DEFAULT_MODEL = 'gemini-3.5-flash-lite'

/**
 * Returns a function that sends a prompt to Gemini and returns the reply text,
 * or null when no API key is configured. The key stays on the server.
 */
export function createGenerator(env) {
  const apiKey = env.GEMINI_API_KEY
  if (!apiKey) return null

  const client = new GoogleGenAI({ apiKey })
  const model = env.GEMINI_MODEL || DEFAULT_MODEL

  return async function generate(prompt) {
    const interaction = await client.interactions.create({
      model,
      system_instruction: SYSTEM_INSTRUCTION,
      input: prompt,
      // Do not keep a copy of the request on Google's side.
      store: false,
      generation_config: { max_output_tokens: 2048 },
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: noteJsonSchema,
      },
    })
    return interaction.output_text ?? ''
  }
}
