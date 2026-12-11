# Security Policy

## Supported Versions

Security fixes are released for the latest published version of each package in this repository (`react-doctor`, `eslint-plugin-react-doctor`, `oxlint-plugin-react-doctor`) and the React Doctor GitHub Action. Please upgrade to the latest version before reporting.

## Reporting a Vulnerability

Please do not report security vulnerabilities through public GitHub issues, discussions, or pull requests.

Instead, email **aiden@million.dev** with:

- A description of the vulnerability and its impact
- The affected package(s) and version(s)
- Steps to reproduce, or a proof of concept
- Any suggested fix, if you have one

You should receive an acknowledgement within 72 hours. We'll keep you updated as we investigate and work on a fix, and will credit you in the release notes unless you'd prefer to remain anonymous.

## Scope

React Doctor reads and analyzes source code, so we take issues where a scanned project can affect the machine or CI runner it is scanned on seriously.

In scope:

- Code execution, file access outside the scanned project, or data exfiltration triggered by scanning a project with the `react-doctor` CLI, the GitHub Action, or the ESLint/oxlint plugins
- Leaking source code, secrets, or tokens beyond what is documented
- Supply chain issues affecting published packages or release workflows

Out of scope:

- False positives or false negatives in lint rules, including security-related rules. Please open a regular issue for these.
- Issues that depend on an already-compromised machine
