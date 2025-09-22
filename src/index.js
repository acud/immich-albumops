#!/usr/bin/env node

import { Command } from 'commander';
import chalk from 'chalk';
import ora from 'ora';
import { Config } from './config.js';
import { ImmichClient } from './immich-client.js';
import { DuplicateDetector } from './duplicate-detector.js';
import { TerminalUI } from './ui.js';
import { AlbumMerger } from './album-merger.js';

const program = new Command();

program
  .name('immich-albumops')
  .description('CLI tool for managing duplicate Immich albums')
  .version('1.0.0');

program
  .command('detect')
  .description('Detect duplicate albums based on photo overlap')
  .option('-m, --min-overlap <percentage>', 'Minimum overlap percentage for detection', '50')
  .option('-r, --report-only', 'Only generate report, do not offer merge options')
  .option('-d, --dry-run', 'Perform dry run without making any changes')
  .option('-s, --server <url>', 'Immich server URL')
  .option('-k, --api-key <key>', 'Immich API key')
  .option('-v, --verbose', 'Enable verbose logging')
  .action(async (options) => {
    try {
      const config = new Config();

      config.override({
        serverUrl: options.server,
        apiKey: options.apiKey,
        minOverlapPercentage: parseInt(options.minOverlap),
        logLevel: options.verbose ? 'debug' : 'info'
      });

      config.validate();

      if (options.verbose) {
        config.printConfiguration();
      }

      const client = new ImmichClient(config.serverUrl, config.apiKey);
      const ui = new TerminalUI();
      const detector = new DuplicateDetector(client);
      const merger = new AlbumMerger(client, ui);

      console.log(chalk.blue('🔗 Testing connection to Immich server...'));
      const connected = await client.testConnection();

      if (!connected) {
        console.log(chalk.red('❌ Could not connect to Immich server. Please check your configuration.'));
        process.exit(1);
      }

      console.log(chalk.green('✅ Connected to Immich server successfully!\n'));

      const spinner = ora('Detecting duplicate albums...').start();
      const duplicateGroups = await detector.findDuplicateAlbums(config.minOverlapPercentage);
      spinner.stop();

      detector.printDuplicateReport(duplicateGroups);

      if (options.reportOnly || duplicateGroups.length === 0) {
        return;
      }

      if (options.dryRun) {
        console.log(chalk.cyan('\n🧪 DRY RUN MODE - No changes will be made to your Immich server\n'));
      }

      const selectedGroups = await ui.selectDuplicateGroups(duplicateGroups, options.dryRun);

      if (selectedGroups.length === 0) {
        console.log(chalk.yellow('No groups selected for merging.'));
        return;
      }

      if (options.dryRun) {
        console.log(chalk.cyan('\n🔍 Performing dry run analysis...'));
        await merger.performDryRun(selectedGroups);
        console.log(chalk.green('\n✅ Dry run completed. No changes were made to your server.'));
        return;
      }

      const confirmed = await ui.confirmMergeOperation(selectedGroups);

      if (!confirmed) {
        console.log(chalk.yellow('Merge operation cancelled.'));
        return;
      }

      console.log(chalk.blue('\n🚀 Starting merge operation...'));
      const results = await merger.mergeAlbumGroups(selectedGroups);

      merger.generateMergeReport(results);

    } catch (error) {
      console.error(chalk.red(`❌ Error: ${error.message}`));
      if (options.verbose) {
        console.error(chalk.gray(error.stack));
      }
      process.exit(1);
    }
  });

program
  .command('config')
  .description('Generate example configuration file')
  .option('-o, --output <file>', 'Output file path', '.env')
  .action(async (options) => {
    try {
      const { writeFileSync } = await import('fs');
      const config = Config.generateExampleConfig();

      writeFileSync(options.output, config);
      console.log(chalk.green(`✅ Example configuration written to: ${options.output}`));
      console.log(chalk.yellow('Please edit the file with your Immich server details.'));
    } catch (error) {
      console.error(chalk.red(`❌ Error writing config: ${error.message}`));
      process.exit(1);
    }
  });

program
  .command('list')
  .description('List all albums without duplicate detection')
  .option('-s, --server <url>', 'Immich server URL')
  .option('-k, --api-key <key>', 'Immich API key')
  .option('-v, --verbose', 'Enable verbose logging')
  .action(async (options) => {
    try {
      const config = new Config();

      config.override({
        serverUrl: options.server,
        apiKey: options.apiKey,
        logLevel: options.verbose ? 'debug' : 'info'
      });

      config.validate();

      const client = new ImmichClient(config.serverUrl, config.apiKey);

      console.log(chalk.blue('🔗 Testing connection to Immich server...'));
      const connected = await client.testConnection();

      if (!connected) {
        console.log(chalk.red('❌ Could not connect to Immich server. Please check your configuration.'));
        process.exit(1);
      }

      const spinner = ora('Fetching albums...').start();
      const albums = await client.getAllAlbums();
      spinner.stop();

      console.log(chalk.cyan(`\n📂 Found ${albums.length} albums:\n`));

      albums.forEach((album, index) => {
        const createdAt = new Date(album.createdAt).toLocaleDateString();
        console.log(chalk.white(`${index + 1}. "${album.albumName}"`));
        console.log(chalk.gray(`   Created: ${createdAt} | Asset count: ${album.assetCount || 0}`));
        if (album.description) {
          console.log(chalk.gray(`   Description: ${album.description}`));
        }
        console.log('');
      });

    } catch (error) {
      console.error(chalk.red(`❌ Error: ${error.message}`));
      if (options.verbose) {
        console.error(chalk.gray(error.stack));
      }
      process.exit(1);
    }
  });

program.parse();