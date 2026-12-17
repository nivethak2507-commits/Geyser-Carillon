#!/usr/bin/env bash
set -euo pipefail

if [[ "$(git branch --show-current)" != "main" ]]; then
  echo "Please switch to main branch first."
  exit 1
fi

if ! git diff --quiet || ! git diff --cached --quiet; then
  echo "Working tree has changes. Commit or stash them first."
  exit 1
fi

add_commit() {
  local message="$1"
  shift
  git add -- "$@"
  git commit -m "$message"
}

# 01
cat > .gitignore <<'EOF'
.DS_Store
Thumbs.db
.vscode/
.idea/
*.log
*.tmp
*.swp
*.swo
EOF
add_commit "Add development environment ignore rules" .gitignore

# 02
cat > .editorconfig <<'EOF'
root = true

[*]
charset = utf-8
end_of_line = lf
insert_final_newline = true
indent_style = space
indent_size = 2
trim_trailing_whitespace = true

[*.md]
trim_trailing_whitespace = false
EOF
add_commit "Add consistent editor configuration" .editorconfig

# 03
cat > .gitattributes <<'EOF'
* text=auto
*.html text eol=lf
*.css text eol=lf
*.js text eol=lf
*.md text eol=lf
*.yml text eol=lf
*.yaml text eol=lf
EOF
add_commit "Normalize source file line endings" .gitattributes

# 04
cat > README.md <<'EOF'
# Geyser Carillon

**Geyser Carillon** is a browser-based 2D horror puzzle game set in a
geothermal abyss.

Explore dangerous chambers, solve acoustic bell puzzles, and escape
before the caldera erupts.

## Project Overview

The game combines platform exploration, sound-based puzzles,
environmental hazards, and survival mechanics.
EOF
add_commit "Document the project overview" README.md

# 05
cat >> README.md <<'EOF'

## Core Gameplay

- Explore geothermal chambers and platforms.
- Inspect carillon consoles for acoustic sequence clues.
- Strike tuned bells in the correct order.
- Unlock acoustic gates.
- Avoid dangerous steam vents.
- Manage friction changes across chambers.
- Reach the exit before eruption pressure becomes critical.
EOF
add_commit "Document core gameplay mechanics" README.md

# 06
cat >> README.md <<'EOF'

## Controls

| Action | Input |
|---|---|
| Move | A / D or Arrow keys |
| Jump | W / Space / Up Arrow |
| Interact | E |
| Strike bells | 1–5 |
| Pause | Escape |
| Touch controls | HUD gamepad button |
EOF
add_commit "Document keyboard and touch controls" README.md

# 07
cat >> README.md <<'EOF'

## Run Locally

No package installation or build process is required.

Clone the repository and open `index.html` in a modern browser.

Alternatively, start a local server:

```bash
python -m http.server 8000
```

Open `http://localhost:8000`.

## Project Structure

```text
.
├── index.html
├── css/
│   └── style.css
└── js/
    ├── audio.js
    ├── game.js
    ├── levels.js
    ├── physics.js
    ├── renderer.js
    └── ui.js
```
EOF
add_commit "Document local setup and project structure" README.md

# 08
cat >> README.md <<'EOF'

## Technology

- HTML5
- CSS3
- JavaScript
- HTML5 Canvas
- Browser audio APIs

## Development

The game is organized into separate scripts for audio, level data,
physics, rendering, interface behavior, and game logic.

Test gameplay manually in a browser after making changes.

## Contribution and Security

See [CONTRIBUTING.md](CONTRIBUTING.md) for contribution guidelines.

See [SECURITY.md](SECURITY.md) for security reporting instructions.

## License

See [LICENSE](LICENSE).
EOF
add_commit "Document technology and development workflow" README.md

# 09
cat > LICENSE <<'EOF'
MIT License

Copyright (c) 2026 Geyser Carillon contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND.
EOF
add_commit "Add MIT license" LICENSE

# 10
cat > CONTRIBUTING.md <<'EOF'
# Contributing

Thank you for your interest in Geyser Carillon.

## Guidelines

- Keep changes focused and easy to review.
- Explain the reason behind each proposed change.
- Avoid unnecessary dependencies.
- Preserve existing gameplay behavior unless a change is intentional.

## Testing

- Open the game in a modern browser.
- Test the main menu and level selection.
- Test keyboard and touch controls.
- Check the browser console for errors.
- Test affected gameplay scenarios.

## Pull Requests

Use the pull request template.
Describe the changes and include testing details.
EOF
add_commit "Add contribution guidelines" CONTRIBUTING.md

# 11
cat > SECURITY.md <<'EOF'
# Security Policy

## Reporting a Vulnerability

Please do not publish exploitable security details in public issues.

Use GitHub private vulnerability reporting if enabled for this repository.

Otherwise, contact the repository maintainer privately through GitHub.

Include:

- Description of the issue.
- Steps to reproduce.
- Expected security impact.
- Relevant browser information.

Please allow reasonable time for investigation before public disclosure.
EOF
add_commit "Add security reporting policy" SECURITY.md

# 12
mkdir -p .github/ISSUE_TEMPLATE
cat > .github/ISSUE_TEMPLATE/bug_report.yml <<'EOF'
name: Bug report
description: Report a reproducible problem
title: "bug: "
labels: ["bug"]
body:
  - type: textarea
    id: summary
    attributes:
      label: Describe the issue
    validations:
      required: true
  - type: textarea
    id: reproduce
    attributes:
      label: Steps to reproduce
    validations:
      required: true
  - type: input
    id: browser
    attributes:
      label: Browser and version
    validations:
      required: true
  - type: textarea
    id: expected
    attributes:
      label: Expected behavior
EOF
add_commit "Add structured bug report template" .github/ISSUE_TEMPLATE/bug_report.yml

# 13
cat > .github/ISSUE_TEMPLATE/feature_request.yml <<'EOF'
name: Feature request
description: Suggest a project improvement
title: "feature: "
labels: ["enhancement"]
body:
  - type: textarea
    id: problem
    attributes:
      label: Problem or opportunity
    validations:
      required: true
  - type: textarea
    id: proposal
    attributes:
      label: Proposed solution
    validations:
      required: true
  - type: textarea
    id: alternatives
    attributes:
      label: Alternatives considered
EOF
add_commit "Add feature request template" .github/ISSUE_TEMPLATE/feature_request.yml

# 14
cat > .github/pull_request_template.md <<'EOF'
## Summary

Describe the purpose of this change.

## Validation

- [ ] Tested in a modern browser.
- [ ] Checked browser console.
- [ ] Tested affected controls.
- [ ] Updated documentation if required.

## Screenshots

Include screenshots for visual changes where useful.
EOF
add_commit "Add pull request review checklist" .github/pull_request_template.md

# 15
mkdir -p .github/workflows
cat > .github/workflows/html-validation.yml <<'EOF'
name: HTML Validation

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  validate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Validate HTML
        uses: validator/validator-action@v2
        with:
          files: index.html
EOF
add_commit "Add automated HTML validation workflow" .github/workflows/html-validation.yml

# 16
cat > .github/workflows/javascript-validation.yml <<'EOF'
name: JavaScript Syntax

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  syntax:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - name: Check JavaScript syntax
        run: |
          for file in js/*.js; do
            node --check "$file"
          done
EOF
add_commit "Add JavaScript syntax validation workflow" .github/workflows/javascript-validation.yml

# 17
cat > .github/workflows/link-check.yml <<'EOF'
name: Documentation Link Check

on:
  push:
    branches: [main]
  pull_request:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read

jobs:
  links:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: Check README links
        uses: lycheeverse/lychee-action@v2
        with:
          args: --no-progress README.md
          fail: true
EOF
add_commit "Add documentation link checking workflow" .github/workflows/link-check.yml

# 18
cat > .github/workflows/pages.yml <<'EOF'
name: Deploy GitHub Pages

on:
  push:
    branches: [main]
  workflow_dispatch:

permissions:
  contents: read
  pages: write
  id-token: write

concurrency:
  group: pages
  cancel-in-progress: true

jobs:
  deploy:
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: .
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
EOF
add_commit "Add GitHub Pages deployment workflow" .github/workflows/pages.yml

# 19
cat > CITATION.cff <<'EOF'
cff-version: 1.2.0
message: "Please cite Geyser Carillon when referencing this software."
title: "Geyser Carillon"
type: software
version: 1.0.0
EOF
add_commit "Add project citation metadata" CITATION.cff

# 20
mkdir -p .github
cat > .github/dependabot.yml <<'EOF'
version: 2
updates:
  - package-ecosystem: github-actions
    directory: /
    schedule:
      interval: monthly
EOF
add_commit "Enable monthly GitHub Actions update checks" .github/dependabot.yml

echo ""
echo "Successfully created 20 commits."
echo "Checking changed files..."
git status --short
echo ""
git log -20 --oneline