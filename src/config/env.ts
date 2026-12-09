/**
 * Environment config. One place to read every setting.
 * Values come from environment variables, with safe local defaults.
 */
export interface EnvConfig {
  baseURL: string;
  port: number;
  llmProvider: 'mock' | 'openai';
  isCI: boolean;
}

export function loadEnv(source: NodeJS.ProcessEnv = process.env): EnvConfig {
  const port = Number(source.PORT ?? 3100);
  const provider = source.LLM_PROVIDER === 'openai' ? 'openai' : 'mock';
  return {
    port,
    baseURL: source.BASE_URL ?? `http://127.0.0.1:${port}`,
    llmProvider: provider,
    isCI: Boolean(source.CI),
  };
}
