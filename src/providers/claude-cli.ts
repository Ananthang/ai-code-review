import { execFile } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { AIProvider, Config, ReviewInput, ProviderResult } from '../types.js';
import { buildReviewPrompt, SYSTEM_INSTRUCTION } from '../review/prompt.js';
import { ProviderResponseSchema } from '../review/validate.js';

// Experimental: trusted, preinstalled CLI only. Never accepts commands or extra arguments.
export class ClaudeCliProvider implements AIProvider {
  readonly name = 'claude-code';
  constructor(private readonly config: Config) {}

  async review(input: ReviewInput, signal: AbortSignal): Promise<ProviderResult> {
    let directory: string | undefined;
    try {
      signal.throwIfAborted();
      if (!this.config.allowExternalProvider || !this.config.providerApiKey) throw new Error('cli_configuration_required');
      const prompt = buildReviewPrompt(input);
      const bytes = Buffer.byteLength(SYSTEM_INSTRUCTION + prompt);
      if (bytes > this.config.maxInputBytes || bytes > this.config.maxInputTokens) throw new Error('request_budget_exceeded');
      const executable = this.config.claudeCliPath || '/usr/local/bin/claude';
      if (!path.isAbsolute(executable)) throw new Error('cli_configuration_required');
      directory = await mkdtemp(path.join(tmpdir(), 'reviewpilot-cli-'));
      const args = ['--bare', '--restricted', '--print', '--output-format', 'json',
        '--tools', '', '--disallowedTools', '*', '--strict-mcp-config', '--mcp-config', '{"mcpServers":{}}',
        '--setting-sources', '', '--settings', '{"disableAllHooks":true}',
        '--no-session-persistence', '--max-turns', '1', '--model', this.config.model,
        '--system-prompt', SYSTEM_INSTRUCTION];
      const output = await new Promise<string>((resolve, reject) => {
        const child = execFile(executable, args, {
          cwd: directory, shell: false, signal, killSignal: 'SIGKILL', timeout: 120000,
          maxBuffer: 1024 * 1024, encoding: 'utf8',
          // Do not inherit GitHub tokens, runner credentials, proxy overrides or project hooks.
          env: { PATH: '/usr/local/bin:/usr/bin:/bin', HOME: directory,
            CLAUDE_CONFIG_DIR: directory, ANTHROPIC_API_KEY: this.config.providerApiKey,
            CLAUDE_CODE_MAX_OUTPUT_TOKENS: String(this.config.maxOutputTokens),
            MAX_THINKING_TOKENS: '0', CLAUDE_CODE_MAX_RETRIES: '0', DISABLE_AUTOUPDATER: '1',
            CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1', },
        }, (error, stdout) => error ? reject(new Error('cli_request_failed')) : resolve(stdout));
        child.stdin?.on('error', () => { /* Process completion reports failure without leaking stdin. */ });
        child.stdin?.end(prompt);
      });
      const envelope = JSON.parse(output);
      if (envelope.type !== 'result' || envelope.subtype !== 'success' || envelope.is_error || typeof envelope.result !== 'string') {
        throw new Error('invalid_response');
      }
      return ProviderResponseSchema.parse(JSON.parse(envelope.result));
    } catch (error) {
      const message = error instanceof Error ? error.message : '';
      throw new Error(signal.aborted ? 'request_aborted' :
        ['request_budget_exceeded', 'cli_configuration_required'].includes(message) ? message : 'cli_request_failed');
    } finally {
      if (directory) await rm(directory, { recursive: true, force: true });
    }
  }
}
