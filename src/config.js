import { readFileSync, existsSync } from 'fs';
import { join } from 'path';
import { homedir } from 'os';
import dotenv from 'dotenv';
import chalk from 'chalk';

export class Config {
  constructor() {
    this.loadEnvironment();
    this.serverUrl = null;
    this.apiKey = null;
    this.minOverlapPercentage = 50;
    this.logLevel = 'info';
  }

  loadEnvironment() {
    const envPaths = [
      '.env',
      '.env.local',
      join(homedir(), '.immich-albumops', 'config'),
      join(process.cwd(), '.env')
    ];

    for (const envPath of envPaths) {
      if (existsSync(envPath)) {
        console.log(chalk.gray(`Loading configuration from: ${envPath}`));
        dotenv.config({ path: envPath });
        break;
      }
    }
  }

  validate() {
    const errors = [];

    this.serverUrl = process.env.IMMICH_SERVER_URL;
    this.apiKey = process.env.IMMICH_API_KEY;
    this.minOverlapPercentage = parseInt(process.env.MIN_OVERLAP_PERCENTAGE) || 50;
    this.logLevel = process.env.LOG_LEVEL || 'info';

    if (!this.serverUrl) {
      errors.push('IMMICH_SERVER_URL is required');
    }

    if (!this.apiKey) {
      errors.push('IMMICH_API_KEY is required');
    }

    if (this.serverUrl && !this.isValidUrl(this.serverUrl)) {
      errors.push('IMMICH_SERVER_URL must be a valid URL');
    }

    if (this.minOverlapPercentage < 0 || this.minOverlapPercentage > 100) {
      errors.push('MIN_OVERLAP_PERCENTAGE must be between 0 and 100');
    }

    if (errors.length > 0) {
      throw new Error(`Configuration validation failed:\n${errors.map(e => `  - ${e}`).join('\n')}`);
    }

    return true;
  }

  isValidUrl(string) {
    try {
      new URL(string);
      return true;
    } catch {
      return false;
    }
  }

  override(options) {
    if (options.serverUrl) this.serverUrl = options.serverUrl;
    if (options.apiKey) this.apiKey = options.apiKey;
    if (options.minOverlapPercentage !== undefined) this.minOverlapPercentage = options.minOverlapPercentage;
    if (options.logLevel) this.logLevel = options.logLevel;
  }

  printConfiguration() {
    console.log(chalk.cyan('🔧 Configuration:'));
    console.log(chalk.white(`  Server URL: ${this.serverUrl}`));
    console.log(chalk.white(`  API Key: ${this.apiKey ? '***' + this.apiKey.slice(-4) : 'Not set'}`));
    console.log(chalk.white(`  Min Overlap: ${this.minOverlapPercentage}%`));
    console.log(chalk.white(`  Log Level: ${this.logLevel}`));
    console.log('');
  }

  static generateExampleConfig() {
    return `# Immich Album Operations Configuration
# Copy this to .env in your project directory or ~/.immich-albumops/config

# Immich server configuration (required)
IMMICH_SERVER_URL=http://localhost:2283
IMMICH_API_KEY=your_api_key_here

# Duplicate detection settings (optional)
MIN_OVERLAP_PERCENTAGE=50

# Logging level (optional)
LOG_LEVEL=info`;
  }
}