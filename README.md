# Website

This website is built using [Docusaurus](https://docusaurus.io/), a modern static website generator.

## Content Management

The source notes are maintained in a separate Obsidian vault. Articles copied into
`docs/published` are the only documentation content included in this website.

Publication status is controlled through each article's frontmatter:

```yaml
draft: true  # Keep the article out of production builds
draft: false # Publish the article
```

Topic folders and their `_category_.json` files determine the generated sidebar
categories and ordering.

## Requirements

- Node.js 18 or later
- [pnpm](https://pnpm.io/) 9

## Installation

```bash
pnpm install
```

## Local Development

```bash
pnpm start
```

This command starts a local development server and opens up a browser window. Most changes are reflected live without having to restart the server.

## Build

```bash
pnpm build
```

This command generates static content into the `build` directory and can be served using any static contents hosting service.

Pull requests run the same production build check in GitHub Actions. Run it locally with:

```bash
pnpm check
```

The check validates article frontmatter and local image references before
building the production site. To run only the content validation:

```bash
pnpm validate:content
```

To preview the production build locally:

```bash
pnpm serve
```

## Deployment

Pushes to `main` are automatically deployed to GitHub Pages by GitHub Actions.

For an emergency manual deployment, use one of the following commands.

Using SSH:

```bash
USE_SSH=true pnpm deploy
```

Not using SSH:

```bash
GIT_USER=<Your GitHub username> pnpm deploy
```

If you are using GitHub pages for hosting, this command is a convenient way to build the website and push to the `gh-pages` branch.
