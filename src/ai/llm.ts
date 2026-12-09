import { loadEnv, type EnvConfig } from '../config/env.ts';
import { MockLlmProvider } from './mockProvider.ts';

export interface LlmRequest {
  /** Which job the model must do. The mock provider uses this to pick a template. */
  task: 'generate-test' | 'heal-locator';
  system: string;
  prompt: string;
}

/** Any LLM can plug in here. Implement `complete` and pass it to the AI helpers. */
export interface LlmProvider {
  readonly name: string;
  complete(request: LlmRequest): Promise<string>;
}

/** Real provider. Only used when LLM_PROVIDER=openai and OPENAI_API_KEY is set. */
export class OpenAiProvider implements LlmProvider {
  readonly name = 'openai';

  constructor(
    private readonly apiKey: string,
    private readonly model = 'gpt-4o-mini',
  ) {}

  async complete({ system, prompt }: LlmRequest): Promise<string> {
    const res = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${this.apiKey}` },
      body: JSON.stringify({
        model: this.model,
        temperature: 0,
        messages: [
          { role: 'system', content: system },
          { role: 'user', content: prompt },
        ],
      }),
    });
    if (!res.ok) throw new Error(`OpenAI request failed with status ${res.status}`);
    const data = (await res.json()) as { choices: { message: { content: string } }[] };
    return data.choices[0].message.content;
  }
}

export function createProvider(
  config: EnvConfig = loadEnv(),
  source: NodeJS.ProcessEnv = process.env,
): LlmProvider {
  if (config.llmProvider === 'openai') {
    if (!source.OPENAI_API_KEY) throw new Error('LLM_PROVIDER=openai needs OPENAI_API_KEY');
    return new OpenAiProvider(source.OPENAI_API_KEY, source.OPENAI_MODEL);
  }
  return new MockLlmProvider();
}
