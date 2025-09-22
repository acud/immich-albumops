import inquirer from 'inquirer';
import chalk from 'chalk';

export class TerminalUI {
  constructor() {
    this.selectedGroups = new Set();
  }

  async selectDuplicateGroups(duplicateGroups, isDryRun = false) {
    if (duplicateGroups.length === 0) {
      console.log(chalk.green('✅ No duplicate albums found!'));
      return [];
    }

    const modeText = isDryRun ? ' (DRY RUN MODE)' : '';
    console.log(chalk.yellow(`\n📋 Select album groups to ${isDryRun ? 'analyze' : 'merge'}${modeText}:\n`));

    const choices = duplicateGroups.map((group, index) => {
      const albumNames = group.albums.map(album => album.albumName).join(', ');
      const assetCount = group.totalUniqueAssets;

      return {
        name: `Group ${index + 1}: ${albumNames} (${assetCount} unique assets)`,
        value: index,
        short: `Group ${index + 1}`
      };
    });

    choices.push(new inquirer.Separator());
    choices.push({
      name: '⚙️  View detailed overlap information',
      value: 'details'
    });

    const { selectedAction } = await inquirer.prompt([
      {
        type: 'list',
        name: 'selectedAction',
        message: 'What would you like to do?',
        choices: [
          {
            name: isDryRun ? '📝 Select groups to analyze' : '📝 Select groups to merge',
            value: 'select'
          },
          {
            name: '🔍 View detailed information',
            value: 'details'
          },
          {
            name: '❌ Exit',
            value: 'exit'
          }
        ]
      }
    ]);

    if (selectedAction === 'exit') {
      return [];
    }

    if (selectedAction === 'details') {
      await this.showDetailedInformation(duplicateGroups);
      return this.selectDuplicateGroups(duplicateGroups, isDryRun);
    }

    const actionText = isDryRun ? 'analyze' : 'merge';
    const { selectedGroups } = await inquirer.prompt([
      {
        type: 'checkbox',
        name: 'selectedGroups',
        message: `Select groups to ${actionText} (use spacebar to select):`,
        choices: choices.filter(choice => typeof choice.value === 'number'),
        validate: (input) => {
          if (input.length === 0) {
            return `Please select at least one group to ${actionText}.`;
          }
          return true;
        }
      }
    ]);

    return selectedGroups.map(index => duplicateGroups[index]);
  }

  async showDetailedInformation(duplicateGroups) {
    console.log(chalk.cyan('\n📊 Detailed Album Overlap Information:\n'));

    duplicateGroups.forEach((group, groupIndex) => {
      console.log(chalk.yellow(`\n━━━ Group ${groupIndex + 1} ━━━`));
      console.log(chalk.gray(`Total unique assets: ${group.totalUniqueAssets}`));

      console.log(chalk.white('\nAlbums in this group:'));
      group.albums.forEach(album => {
        const assetCount = album.assets ? album.assets.length : 0;
        const createdAt = new Date(album.createdAt).toLocaleDateString();
        console.log(chalk.white(`  📁 "${album.albumName}"`));
        console.log(chalk.gray(`     ${assetCount} assets | Created: ${createdAt}`));
        if (album.description) {
          console.log(chalk.gray(`     Description: ${album.description}`));
        }
      });

      console.log(chalk.white('\nOverlap details:'));
      group.overlaps.forEach(overlap => {
        const percentage = chalk.green(`${overlap.overlapPercentage}%`);
        const count = chalk.blue(overlap.overlapCount);
        console.log(chalk.white(`  "${overlap.albumA.albumName}" ↔ "${overlap.albumB.albumName}"`));
        console.log(chalk.gray(`    ${count} shared assets (${percentage} overlap)`));
      });
    });

    await inquirer.prompt([
      {
        type: 'input',
        name: 'continue',
        message: 'Press Enter to continue...'
      }
    ]);
  }

  async confirmMergeOperation(selectedGroups) {
    if (selectedGroups.length === 0) {
      return false;
    }

    console.log(chalk.yellow('\n📋 Merge Summary:'));

    selectedGroups.forEach((group, index) => {
      console.log(chalk.cyan(`\nGroup ${index + 1}:`));
      group.albums.forEach(album => {
        const assetCount = album.assets ? album.assets.length : 0;
        console.log(chalk.white(`  📁 "${album.albumName}" (${assetCount} assets)`));
      });
      console.log(chalk.gray(`  → Will be merged into 1 album with ${group.totalUniqueAssets} unique assets`));
    });

    const { confirmed } = await inquirer.prompt([
      {
        type: 'confirm',
        name: 'confirmed',
        message: chalk.red('⚠️  Are you sure you want to merge these albums? This action cannot be undone.'),
        default: false
      }
    ]);

    return confirmed;
  }

  async selectMergeTarget(albums) {
    const choices = albums.map((album, index) => ({
      name: `"${album.albumName}" (${album.assets ? album.assets.length : 0} assets, created ${new Date(album.createdAt).toLocaleDateString()})`,
      value: index,
      short: album.albumName
    }));

    choices.push(new inquirer.Separator());
    choices.push({
      name: '🆕 Create new album',
      value: 'new'
    });

    const { target } = await inquirer.prompt([
      {
        type: 'list',
        name: 'target',
        message: 'Which album should be the merge target?',
        choices
      }
    ]);

    if (target === 'new') {
      const { albumName, description } = await inquirer.prompt([
        {
          type: 'input',
          name: 'albumName',
          message: 'Enter name for the new merged album:',
          validate: (input) => {
            if (!input.trim()) {
              return 'Album name cannot be empty.';
            }
            return true;
          }
        },
        {
          type: 'input',
          name: 'description',
          message: 'Enter description (optional):',
          default: ''
        }
      ]);

      return { type: 'new', albumName, description };
    }

    return { type: 'existing', album: albums[target] };
  }

  displayProgress(message) {
    console.log(chalk.blue(`⏳ ${message}`));
  }

  displaySuccess(message) {
    console.log(chalk.green(`✅ ${message}`));
  }

  displayError(message) {
    console.log(chalk.red(`❌ ${message}`));
  }

  displayWarning(message) {
    console.log(chalk.yellow(`⚠️  ${message}`));
  }
}