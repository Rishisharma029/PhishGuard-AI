# Contributing to PhishGuard AI

First off, thank you for considering contributing to PhishGuard AI! It's people like you who make open-source a fantastic tool for the cybersecurity community.

Please take a moment to review this document to make the contribution process clean, effective, and collaborative.

---

## 🛠️ Code of Conduct

By participating in this project, you agree to abide by our [Code of Conduct](CODE_OF_CONDUCT.md). Please report any unacceptable behavior to the repository maintainers.

## 🐛 How Can I Contribute?

### Reporting Bugs
- **Search first**: Check the [Issues tracker](https://github.com/Rishisharma029/PhishGuard-AI/issues) to see if the bug has already been reported.
- **File a detailed issue**: If it's a new bug, open a new issue containing:
  - A clear and descriptive title.
  - Steps to reproduce the behavior.
  - Expected vs. actual results.
  - Relevant logs, screenshots, or code snippets.

### Suggesting Enhancements
- Open an issue explaining:
  - What the feature does.
  - Why it is useful (use cases).
  - Suggestions for implementation or API layout.

### Pull Requests
1. **Fork the repository** and clone it locally.
2. **Create a branch** named after the feature or fix: `git checkout -b feat/my-new-feature` or `git checkout -b fix/issue-name`.
3. **Commit your changes** with clear and descriptive messages following the [Conventional Commits](https://www.conventionalcommits.org/) standard (e.g. `feat: add email phishing analyzer`).
4. **Write tests** for any new features or bug fixes.
5. **Run local verification**:
   - For frontend: `npm run lint` & `npm run build`
   - For backend: `python scripts/test_pipeline.py` & compile check.
6. **Push to your fork** and open a Pull Request against the `main` branch of `Rishisharma029/PhishGuard-AI`.

---

## 💻 Local Development Guidelines

### Coding Standards
- **Frontend (TypeScript/React)**:
  - Use functional components and hooks.
  - Enforce clean layout separations in feature directories.
  - Do not commit linting errors (run `npm run lint`).
- **Backend (Python/FastAPI)**:
  - All new analyzers must implement the `BaseAnalyzer` interface and register themselves using `@AnalyzerRegistry.register`.
  - Document all Pydantic schemas and SQLAlchemy models.
  - Add type hints to all function signatures.

### Feature Registry compliance
If you add a new heuristic feature to an analyzer:
1. Register it in `backend/app/features/scanner/feature_registry.py` under the appropriate category.
2. Increment the `schema_version` if the signature or value representation changes.
