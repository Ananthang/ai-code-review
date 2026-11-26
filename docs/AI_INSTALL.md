# Install ReviewPilot with your AI coding assistant

Paste this prompt into Claude Code, Codex, Gemini CLI, Cursor, GitHub Copilot, or another assistant with access to your repository. This is an installation prompt; these tools do not all run as review providers inside the Action.

```text
Install ReviewPilot AI (https://github.com/Ananthang/ai-code-review) in this repository.
Read its README, action.yml and docs/AI_INSTALL.md from the selected release before editing.
Inspect existing workflows and preserve unrelated settings. Create or update one reviewpilot.yml;
do not create duplicate review workflows.
Resolve the newest suitable published release and pin its full commit SHA. Verify that its
metadata supports every input you use. Do not assume unreleased features exist at @v1.
Use Gemini by default with repository variable AI_MODEL (an explicit available model ID) and
secret AI_PROVIDER_API_KEY. If I choose another provider, use AI_PROVIDER for its provider ID.
Ask me for the provider/model choice if the repository does not specify it; never invent a model.
Keep fallback disabled and max-requests: 1, max-input-tokens: 12000, max-output-tokens: 2000,
max-findings: 5, incremental: true, require-evidence: true, min-severity: medium.
Explain that selected diffs and bounded context go to the selected provider, then configure
allow-external-provider: true only with my agreement. Never ask me to paste keys into this chat,
commit them, print secret values, or read .env files. Tell me how to add the secret in GitHub Settings.
Trigger on pull_request opened/synchronize/reopened, issue_comment created, and
pull_request_review_comment created. Permissions: contents: read, pull-requests: write, issues: write.
Use the Action's event filtering; no long client-side if condition. Set a 5-minute job timeout.
Use PR-number concurrency with cancel-in-progress: false. Never use pull_request_target or
checkout/execute PR code. No checkout is needed for the basic API provider installation.
Use inline custom-instructions when needed; a file is not available without a trusted checkout.
Keep usage-tracking: false. Explain that the optional counter sends only a fixed review-run event,
not repository names or code, to a separately configured HTTPS collector. Do not enable it silently.
Validate workflow syntax and input names. Show the diff, missing secrets/variables, and how to
try /review on a small same-repository PR after the workflow is merged into the default branch.
Do not publish a release or claim a live review passed without actually observing it.
```

## Provider selection

| Provider input | Key | Model |
| --- | --- | --- |
| `gemini` (default) | Gemini API key | Explicit Gemini model ID |
| `openai` | OpenAI API key | Explicit Responses API-compatible model |
| `anthropic` | Anthropic API key | Explicit Claude model ID |
| `openrouter` | OpenRouter API key | Explicit `vendor/model` supporting JSON output |
| `ollama` | Optional Ollama key | Model already installed on your reachable server |
| `claude-code` (experimental) | Anthropic API key | Explicit Claude model ID; trusted preinstalled CLI required |

Use `provider: ${{ vars.AI_PROVIDER || 'gemini' }}`, `model: ${{ vars.AI_MODEL }}` and
`provider-api-key: ${{ secrets.AI_PROVIDER_API_KEY }}` for variable-driven configuration.
The secret must match the selected provider. OpenRouter routes selected code through OpenRouter
and an upstream model provider. The Action requests JSON support, disables routing fallbacks,
and requests providers that deny data collection; this does not promise zero retention.
See [OpenRouter routing](https://openrouter.ai/docs/guides/routing/provider-selection).

## Claude Code runtime (experimental)

Install a pinned, trusted Claude Code release on a clean Linux/macOS runner **before** the review
step and without provider credentials in the installation step. Set `claude-cli-path` to its
absolute executable path (default `/usr/local/bin/claude`). Use a release supporting `--bare`
and `--restricted`, and smoke-test it before rollout. The Action does not download a CLI or
execute a user-supplied shell command. A missing/unsupported CLI fails the review safely.

```yaml
- uses: Ananthang/ai-code-review@v1 # Use a released SHA containing this adapter
  with:
    provider: claude-code
    claude-cli-path: /usr/local/bin/claude
    model: ${{ vars.AI_MODEL }}
    provider-api-key: ${{ secrets.ANTHROPIC_API_KEY }}
    allow-external-provider: 'true'
```

The adapter uses a temporary working directory and home, a restricted environment, stdin input,
disabled tools/MCP/hooks, no session persistence, one agent turn, a 120-second timeout and bounded
output capture. Only an Anthropic API key is supported, not subscription login credentials.
Treat the runner and installed binary as trusted: flags are not an operating-system sandbox.
The adapter requests zero CLI retries, but CLI internals can add tokens and auxiliary requests; `max-requests` bounds adapter invocations,
not internal CLI HTTP calls. Use `anthropic` for tighter API budgets. Codex/Gemini CLI runtime
adapters are not implemented; use their API providers or these tools to perform installation.
See [Claude CLI flags](https://code.claude.com/docs/en/cli-reference) and
[headless behavior](https://code.claude.com/docs/en/headless).

## Marketplace release

The README and action.yml contain the installation entry point and provider metadata for the next
release. New inputs will not work on older tags. Publish a release containing source, rebuilt dist,
and docs, then inspect the Marketplace page and test the pinned release from a separate repository.
See [GitHub's publication instructions](https://docs.github.com/en/actions/how-tos/create-and-publish-actions/publish-in-github-marketplace).
