import chalk from 'chalk';
import inquirer from 'inquirer';

export class AlbumMerger {
  constructor(client, ui) {
    this.client = client;
    this.ui = ui;
  }

  async mergeAlbumGroups(selectedGroups) {
    const results = [];

    for (let i = 0; i < selectedGroups.length; i++) {
      const group = selectedGroups[i];
      console.log(chalk.cyan(`\n🔄 Processing group ${i + 1}/${selectedGroups.length}...`));

      try {
        const result = await this.mergeAlbumGroup(group);
        results.push(result);
        this.ui.displaySuccess(`Group ${i + 1} merged successfully!`);
      } catch (error) {
        this.ui.displayError(`Failed to merge group ${i + 1}: ${error.message}`);
        results.push({ success: false, error: error.message, group });
      }
    }

    return results;
  }

  async mergeAlbumGroup(group) {
    const { albums } = group;

    if (albums.length < 2) {
      throw new Error('Cannot merge less than 2 albums');
    }

    const mergeTarget = await this.ui.selectMergeTarget(albums);
    let targetAlbum;

    if (mergeTarget.type === 'new') {
      this.ui.displayProgress(`Creating new album "${mergeTarget.albumName}"...`);
      targetAlbum = await this.client.createAlbum(mergeTarget.albumName, mergeTarget.description);
    } else {
      targetAlbum = mergeTarget.album;
    }

    const allAssetIds = this.collectUniqueAssets(albums);
    const sourceAlbums = albums.filter(album => album.id !== targetAlbum.id);

    this.ui.displayProgress(`Adding ${allAssetIds.length} unique assets to target album...`);

    try {
      await this.client.addAssetsToAlbum(targetAlbum.id, Array.from(allAssetIds));
    } catch (error) {
      this.ui.displayWarning(`Some assets may already be in the target album: ${error.message}`);
    }

    for (const sourceAlbum of sourceAlbums) {
      this.ui.displayProgress(`Removing source album "${sourceAlbum.albumName}"...`);

      try {
        await this.verifyAssetsInTargetAlbum(targetAlbum.id, sourceAlbum.assetIds);
        await this.client.deleteAlbum(sourceAlbum.id);
        this.ui.displaySuccess(`Deleted album "${sourceAlbum.albumName}"`);
      } catch (error) {
        this.ui.displayWarning(`Could not delete album "${sourceAlbum.albumName}": ${error.message}`);
      }
    }

    return {
      success: true,
      targetAlbum,
      mergedAlbums: sourceAlbums,
      totalAssetsPreserved: allAssetIds.length
    };
  }

  collectUniqueAssets(albums) {
    const allAssetIds = new Set();

    albums.forEach(album => {
      if (album.assetIds) {
        album.assetIds.forEach(id => allAssetIds.add(id));
      }
    });

    return allAssetIds;
  }

  async verifyAssetsInTargetAlbum(targetAlbumId, sourceAssetIds) {
    try {
      const targetAssets = await this.client.getAlbumAssets(targetAlbumId);
      const targetAssetIds = new Set(targetAssets.map(asset => asset.id));

      const missingAssets = Array.from(sourceAssetIds).filter(id => !targetAssetIds.has(id));

      if (missingAssets.length > 0) {
        this.ui.displayWarning(`${missingAssets.length} assets not found in target album. Re-adding...`);
        await this.client.addAssetsToAlbum(targetAlbumId, missingAssets);
      }

      return true;
    } catch (error) {
      this.ui.displayWarning(`Could not verify assets in target album: ${error.message}`);
      return false;
    }
  }

  async validateMergeOperation(group) {
    const issues = [];

    if (!group.albums || group.albums.length < 2) {
      issues.push('Group must contain at least 2 albums');
    }

    for (const album of group.albums) {
      if (!album.id) {
        issues.push(`Album "${album.albumName}" is missing ID`);
      }

      if (!album.assetIds) {
        issues.push(`Album "${album.albumName}" is missing asset information`);
      }
    }

    if (issues.length > 0) {
      throw new Error(`Validation failed: ${issues.join(', ')}`);
    }

    return true;
  }

  async performDryRun(selectedGroups) {
    console.log(chalk.cyan('\n🔍 Performing dry run analysis...\n'));

    let totalAssets = 0;
    let totalAlbumsToDelete = 0;
    const validGroups = [];
    const invalidGroups = [];

    for (let i = 0; i < selectedGroups.length; i++) {
      const group = selectedGroups[i];
      console.log(chalk.yellow(`━━━ Group ${i + 1} ━━━`));

      try {
        await this.validateMergeOperation(group);

        const allAssetIds = this.collectUniqueAssets(group.albums);
        const albumNames = group.albums.map(a => `"${a.albumName}"`).join(', ');

        console.log(chalk.white(`📂 Albums in group: ${albumNames}`));
        console.log(chalk.white(`📸 Total unique assets: ${allAssetIds.size}`));
        console.log(chalk.white(`🗑️  Albums to be deleted: ${group.albums.length - 1}`));

        // Show individual album details
        console.log(chalk.gray('\n  Album details:'));
        group.albums.forEach(album => {
          const assetCount = album.assets ? album.assets.length : 0;
          const createdAt = new Date(album.createdAt).toLocaleDateString();
          console.log(chalk.gray(`    • "${album.albumName}": ${assetCount} assets (created ${createdAt})`));
        });

        // Show what would happen in merge
        console.log(chalk.cyan('\n  🔄 Merge simulation:'));
        console.log(chalk.cyan(`    1. Select or create target album`));
        console.log(chalk.cyan(`    2. Add ${allAssetIds.size} unique assets to target`));
        console.log(chalk.cyan(`    3. Verify all assets are preserved`));
        console.log(chalk.cyan(`    4. Delete ${group.albums.length - 1} source albums`));

        console.log(chalk.green('  ✅ Validation passed - Ready for merge'));

        totalAssets += allAssetIds.size;
        totalAlbumsToDelete += group.albums.length - 1;
        validGroups.push(group);

      } catch (error) {
        console.log(chalk.red(`  ❌ Validation failed: ${error.message}`));
        invalidGroups.push({ group, error: error.message });
      }

      console.log('');
    }

    // Summary
    console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
    console.log(chalk.cyan('📊 DRY RUN SUMMARY'));
    console.log(chalk.cyan('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━'));
    console.log(chalk.green(`✅ Valid groups: ${validGroups.length}`));
    console.log(chalk.red(`❌ Invalid groups: ${invalidGroups.length}`));
    console.log(chalk.white(`📸 Total assets to preserve: ${totalAssets}`));
    console.log(chalk.white(`🗑️  Total albums to be deleted: ${totalAlbumsToDelete}`));

    if (invalidGroups.length > 0) {
      console.log(chalk.red('\n❌ Issues found:'));
      invalidGroups.forEach((item, index) => {
        const albumNames = item.group.albums.map(a => `"${a.albumName}"`).join(', ');
        console.log(chalk.red(`  ${index + 1}. ${albumNames}: ${item.error}`));
      });
    }

    if (validGroups.length > 0) {
      console.log(chalk.green('\n✅ Ready to merge:'));
      validGroups.forEach((group, index) => {
        const albumNames = group.albums.map(a => `"${a.albumName}"`).join(', ');
        const assetCount = this.collectUniqueAssets(group.albums).size;
        console.log(chalk.green(`  ${index + 1}. ${albumNames} (${assetCount} assets)`));
      });
    }

    console.log(chalk.yellow('\n💡 To perform the actual merge, run the command again without --dry-run'));

    return { validGroups, invalidGroups, totalAssets, totalAlbumsToDelete };
  }

  generateMergeReport(results) {
    console.log(chalk.cyan('\n📊 Merge Operation Report:\n'));

    const successful = results.filter(r => r.success);
    const failed = results.filter(r => !r.success);

    console.log(chalk.green(`✅ Successfully merged: ${successful.length} groups`));
    console.log(chalk.red(`❌ Failed to merge: ${failed.length} groups`));

    if (successful.length > 0) {
      console.log(chalk.white('\nSuccessful merges:'));
      successful.forEach((result, index) => {
        const mergedNames = result.mergedAlbums.map(a => `"${a.albumName}"`).join(', ');
        console.log(chalk.white(`  ${index + 1}. Merged ${mergedNames} into "${result.targetAlbum.albumName}"`));
        console.log(chalk.gray(`     ${result.totalAssetsPreserved} assets preserved`));
      });
    }

    if (failed.length > 0) {
      console.log(chalk.white('\nFailed merges:'));
      failed.forEach((result, index) => {
        const albumNames = result.group.albums.map(a => `"${a.albumName}"`).join(', ');
        console.log(chalk.white(`  ${index + 1}. Failed to merge ${albumNames}`));
        console.log(chalk.red(`     Error: ${result.error}`));
      });
    }

    const totalAssets = successful.reduce((sum, result) => sum + result.totalAssetsPreserved, 0);
    console.log(chalk.cyan(`\n📈 Total assets preserved: ${totalAssets}`));
  }
}