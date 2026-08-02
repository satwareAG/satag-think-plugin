# satware® AI think

A TypingMind plugin providing structured, multi-step reasoning for complex
problems. Runs entirely in the TypingMind iframe sandbox: no MCP server, no
stdio, no external process. Thought history and branches persist within a
conversation.

## Tools provided

| Tool | Description |
|------|-------------|
| `sequential_thinking` | Dynamic and reflective problem-solving through thoughts |

## Installation

Import this plugin in TypingMind by pasting the GitHub URL:

```
https://github.com/satwareAG/satag-think-plugin
```

No user settings, no authentication, no permissions required. The plugin
activates automatically (`turnedOnByDefault: true`).

## Repository structure

```
implementation.js   - Primary function (sequential_thinking) - loaded by TypingMind
plugin.json         - TypingMind plugin definition (code in pluginFunctions[])
README.md           - This file
LICENSE             - MIT license
```

## Development

```bash
node tests/run-tests.js    # Run the test suite (27 tests, zero dependencies)
node --check implementation.js    # Verify JS syntax
jq . plugin.json           # Verify JSON validity
```

No dependencies, no build step, no npm scripts. Tests run in the private Gitea
variant only; the public GitHub mirror contains no test suite.

## Constraints

- **No external dependencies**: All logic runs in the browser sandbox.
- **No PII leakage**: No thought content is written to logs or external storage.
- **Error handling**: Invalid input returns `{ isError: true, error: "..." }`
  rather than throwing.
- **State persistence**: Thought history and branches survive across calls
  via `resources.previousRunOutput`.

## Owner

Jane Alesi (AI Architect), satware AG.

## License

MIT
