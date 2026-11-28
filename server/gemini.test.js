import { describe, expect, it, vi } from 'vitest'

const create = vi.fn(async () => ({ output_text: '{"ok":true}' }))
vi.mock('@google/genai', () => ({
  GoogleGenAI: class {
    interactions = { create }
  },
}))

const { createGenerator } = await import('./gemini.js')

describe('Gemini request', () => {
  it('does not store the request and asks for JSON that matches the schema', async () => {
    const generate = createGenerator({ GEMINI_API_KEY: 'test-key' })
    expect(await generate('prompt')).toBe('{"ok":true}')
    const args = create.mock.calls[0][0]
    expect(args.store).toBe(false)
    expect(args.model).toBe('gemini-3.5-flash-lite')
    expect(args.input).toBe('prompt')
    expect(args.response_format.mime_type).toBe('application/json')
    expect(args.response_format.schema.required).toContain('tips')
  })

  it('uses the configured model and tolerates an empty reply', async () => {
    create.mockResolvedValueOnce({})
    const generate = createGenerator({
      GEMINI_API_KEY: 'k',
      GEMINI_MODEL: 'other',
    })
    expect(await generate('p')).toBe('')
    expect(create.mock.calls.at(-1)[0].model).toBe('other')
  })
})
