# Immich Album Operations

A powerful CLI tool for managing duplicate albums in your Immich photo management system. This tool helps you identify albums with overlapping photos and provides an interactive interface to merge them, ensuring no photos are lost in the process.

## Features

- 🔍 **Smart Duplicate Detection**: Automatically finds albums with overlapping photos based on configurable overlap percentage
- 📋 **Interactive Terminal UI**: Checkbox interface for selecting album groups to merge
- 🔄 **Safe Merging**: Ensures all photos are preserved during the merge process
- ⚙️ **Configurable Thresholds**: Customize minimum overlap percentage for detection
- 📊 **Detailed Reports**: View comprehensive overlap information before merging
- 🛡️ **Robust Error Handling**: Comprehensive validation and error recovery

## Installation

1. Clone this repository or download the source code
2. Install dependencies:
   ```bash
   npm install
   ```
3. Make the CLI globally available:
   ```bash
   npm link
   ```

## Configuration

### Option 1: Environment Variables

Create a `.env` file in the project directory:

```env
IMMICH_SERVER_URL=http://localhost:2283
IMMICH_API_KEY=your_api_key_here
MIN_OVERLAP_PERCENTAGE=50
LOG_LEVEL=info
```

### Option 2: Generate Configuration Template

```bash
immich-albumops config
```

This creates a `.env` file with example configuration that you can edit.

### Option 3: Command Line Arguments

Pass configuration directly via command line arguments (see Usage section).

## Getting Your Immich API Key

1. Log into your Immich web interface
2. Click your user icon in the top-right corner
3. Select "API Keys"
4. Click "Create API Key"
5. Copy the generated key and use it in your configuration

## Usage

> **⚠️ IMPORTANT**: Always start with `--dry-run` to analyze your albums safely before making any changes!

### Detect and Merge Duplicate Albums

```bash
# Use configuration from .env file
immich-albumops detect

# Override configuration with command line arguments
immich-albumops detect --server http://localhost:2283 --api-key your_key_here

# Set custom overlap threshold (default: 50%)
immich-albumops detect --min-overlap 75

# Dry run mode - analyze without making changes (RECOMMENDED FIRST)
immich-albumops detect --dry-run

# Generate report only (no merge option)
immich-albumops detect --report-only

# Verbose output for debugging
immich-albumops detect --verbose
```

### List All Albums

```bash
# List all albums without duplicate detection
immich-albumops list

# With custom server settings
immich-albumops list --server http://localhost:2283 --api-key your_key_here
```

### Generate Configuration File

```bash
# Create .env file with example configuration
immich-albumops config

# Create configuration file with custom name
immich-albumops config --output my-config.env
```

## How It Works

### Duplicate Detection Algorithm

1. **Fetch Albums**: Retrieves all albums from your Immich server
2. **Asset Analysis**: For each album, fetches the list of photos/videos (assets)
3. **Overlap Calculation**: Compares each pair of albums to find shared assets
4. **Grouping**: Albums with overlap above the threshold are grouped together
5. **Reporting**: Displays detailed information about overlapping album groups

### Merge Process

1. **Selection**: Interactive UI allows you to select which groups to merge
2. **Target Selection**: For each group, choose an existing album or create a new one as the merge target
3. **Asset Consolidation**: All unique assets from the group are added to the target album
4. **Cleanup**: Source albums are safely deleted after verifying assets are preserved
5. **Verification**: Final check ensures no assets were lost during the process

## Interactive Interface

The tool provides a user-friendly terminal interface:

- **📋 Checkbox Selection**: Use spacebar to select album groups for merging
- **🔍 Detailed View**: Option to view comprehensive overlap information
- **⚠️ Confirmation**: Safety prompts before performing destructive operations
- **📊 Progress Tracking**: Real-time feedback during merge operations

## Configuration Options

| Option | Environment Variable | CLI Flag | Default | Description |
|--------|---------------------|----------|---------|-------------|
| Server URL | `IMMICH_SERVER_URL` | `--server` | - | Immich server URL (required) |
| API Key | `IMMICH_API_KEY` | `--api-key` | - | Immich API key (required) |
| Min Overlap | `MIN_OVERLAP_PERCENTAGE` | `--min-overlap` | 50 | Minimum overlap percentage for detection |
| Dry Run | - | `--dry-run` | false | Analyze without making changes (recommended first) |
| Report Only | - | `--report-only` | false | Generate report without merge options |
| Log Level | `LOG_LEVEL` | `--verbose` | info | Logging verbosity level |

## Examples

### Basic Usage

```bash
# Set up configuration
immich-albumops config
# Edit .env file with your server details

# RECOMMENDED: Start with a dry run to analyze without making changes
immich-albumops detect --dry-run

# After reviewing dry run results, perform the actual merge
immich-albumops detect

# View detailed overlap information before deciding
# Select "View detailed information" in the interactive menu
```

### Advanced Usage

```bash
# High precision detection with dry run (75% overlap required)
immich-albumops detect --min-overlap 75 --dry-run

# Report only - no merge options
immich-albumops detect --report-only --verbose

# Comprehensive dry run with all settings
immich-albumops detect \
  --server https://photos.example.com \
  --api-key ixrh8493hskjdhf83hsd \
  --min-overlap 60 \
  --dry-run \
  --verbose

# Execute actual merge after dry run validation
immich-albumops detect \
  --server https://photos.example.com \
  --api-key ixrh8493hskjdhf83hsd \
  --min-overlap 60 \
  --verbose
```

## Safety Features

- **🧪 Dry Run Mode**: Test and analyze merge operations without making any changes to your server
- **Asset Preservation**: Verifies all assets are in the target album before deleting source albums
- **Validation**: Comprehensive input validation and error checking
- **Rollback Protection**: Operation confirmation prompts prevent accidental data loss
- **Detailed Logging**: Verbose mode provides detailed operation logs for troubleshooting

## Troubleshooting

### Connection Issues

```bash
# Test your connection with the list command
immich-albumops list --verbose

# Common issues:
# 1. Wrong server URL (check protocol: http vs https)
# 2. Invalid API key (regenerate in Immich web interface)
# 3. Network connectivity (firewall, VPN, etc.)
```

### Permission Issues

Ensure your API key has the following permissions:
- `album.read` - To fetch album information
- `album.create` - To create new merged albums
- `album.delete` - To delete source albums after merging
- `albumAsset.create` - To add assets to albums

### No Duplicates Found

- Lower the overlap threshold: `--min-overlap 25`
- Use `--report-only --verbose` to see detailed analysis
- Check if albums actually contain the same photos

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests if applicable
5. Submit a pull request

## License

MIT License - see LICENSE file for details

## Disclaimer

This tool modifies your Immich album structure. While it includes safety measures to prevent data loss, please ensure you have backups of your Immich database before performing large merge operations. Always test with a small number of albums first.

## Support

If you encounter issues:

1. Enable verbose logging: `--verbose`
2. Check the troubleshooting section above
3. Ensure your Immich server is up to date
4. Verify API key permissions

For bugs and feature requests, please open an issue in the repository.