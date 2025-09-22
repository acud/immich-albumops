# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Immich Album Operations is a Node.js CLI tool for managing duplicate albums in Immich photo management systems. The tool identifies albums with overlapping photos and provides an interactive terminal interface to merge them safely.

## Development Commands

### Running the Application
```bash
# Start the CLI (development)
npm run dev

# Start the CLI (production)
npm start
# or directly:
node src/index.js

# Make globally available for testing
npm link
```

### Code Quality
```bash
# Lint the codebase
npm run lint

# Format code
npm run format
```

### CLI Usage Examples
```bash
# Basic detection with dry run (recommended first)
immich-albumops detect --dry-run

# Generate configuration file
immich-albumops config

# List all albums
immich-albumops list

# Full detection with custom overlap threshold
immich-albumops detect --min-overlap 75 --verbose
```

## Architecture

### Core Components

- **`src/index.js`** - Main CLI entry point using Commander.js with three commands: `detect`, `config`, and `list`
- **`src/config.js`** - Configuration management with environment variable loading from multiple locations
- **`src/immich-client.js`** - Immich API client with axios, handles authentication and rate limiting
- **`src/duplicate-detector.js`** - Core duplicate detection algorithm comparing album assets
- **`src/album-merger.js`** - Handles the album merging process with safety checks
- **`src/ui.js`** - Terminal UI using inquirer for interactive album group selection

### Key Workflow

1. **Configuration**: Loads from `.env`, `.env.local`, `~/.immich-albumops/config`, or CLI args
2. **Connection**: Tests Immich server connectivity via `/api/server-info/ping`
3. **Detection**: Fetches all albums, compares asset overlap using Set intersections
4. **UI**: Presents duplicate groups via checkbox interface
5. **Merging**: Safely consolidates assets into target albums with verification

### Configuration Priority

CLI arguments override environment variables. The config system searches these paths in order:
- `.env`
- `.env.local`
- `~/.immich-albumops/config`
- `./env` (current working directory)

### Required Environment Variables

```env
IMMICH_SERVER_URL=http://localhost:2283
IMMICH_API_KEY=your_api_key_here
```

### Optional Configuration

```env
MIN_OVERLAP_PERCENTAGE=50
LOG_LEVEL=info
```

## Key Features

- **Dry Run Mode**: Always test with `--dry-run` before making changes
- **Interactive Selection**: Checkbox interface for selecting album groups to merge
- **Asset Preservation**: Verifies all assets are preserved during merge operations
- **Configurable Thresholds**: Customize minimum overlap percentage for detection
- **Comprehensive Error Handling**: Network timeouts, API errors, and validation

## Development Notes

- Uses ES modules (`"type": "module"` in package.json)
- Main entry point has executable permissions and shebang for CLI usage
- Axios client configured with 30s timeout and proper error interceptors
- Terminal UI uses chalk for colors, ora for spinners, inquirer for interaction
- All async operations properly handle errors with user-friendly messages