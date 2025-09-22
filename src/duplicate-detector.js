import chalk from 'chalk';

export class DuplicateDetector {
  constructor(client) {
    this.client = client;
  }

  async findDuplicateAlbums(minOverlapPercentage = 50) {
    console.log(chalk.blue('🔍 Fetching all albums...'));
    const albums = await this.client.getAllAlbums();

    if (!albums || albums.length === 0) {
      console.log(chalk.yellow('No albums found.'));
      return [];
    }

    console.log(chalk.blue(`📂 Found ${albums.length} albums. Analyzing for duplicates...`));

    const albumsWithAssets = await this.fetchAlbumsWithAssets(albums);
    const duplicateGroups = this.detectOverlappingAlbums(albumsWithAssets, minOverlapPercentage);

    return duplicateGroups;
  }

  async fetchAlbumsWithAssets(albums) {
    const albumsWithAssets = [];

    for (let i = 0; i < albums.length; i++) {
      const album = albums[i];
      try {
        console.log(chalk.gray(`  Fetching assets for "${album.albumName}" (${i + 1}/${albums.length})`));
        const assets = await this.client.getAlbumAssets(album.id);

        albumsWithAssets.push({
          ...album,
          assets: assets,
          assetIds: new Set(assets.map(asset => asset.id))
        });
      } catch (error) {
        console.warn(chalk.yellow(`⚠️  Could not fetch assets for album "${album.albumName}": ${error.message}`));
        albumsWithAssets.push({
          ...album,
          assets: [],
          assetIds: new Set()
        });
      }
    }

    return albumsWithAssets;
  }

  detectOverlappingAlbums(albums, minOverlapPercentage) {
    const duplicateGroups = [];
    const processedAlbums = new Set();

    for (let i = 0; i < albums.length; i++) {
      const albumA = albums[i];

      if (processedAlbums.has(albumA.id) || albumA.assetIds.size === 0) {
        continue;
      }

      const overlappingAlbums = [albumA];

      for (let j = i + 1; j < albums.length; j++) {
        const albumB = albums[j];

        if (processedAlbums.has(albumB.id) || albumB.assetIds.size === 0) {
          continue;
        }

        const overlapData = this.calculateOverlap(albumA.assetIds, albumB.assetIds);

        if (overlapData.overlapPercentage >= minOverlapPercentage) {
          overlappingAlbums.push(albumB);
          processedAlbums.add(albumB.id);
        }
      }

      if (overlappingAlbums.length > 1) {
        processedAlbums.add(albumA.id);

        const group = {
          albums: overlappingAlbums,
          totalUniqueAssets: this.countUniqueAssets(overlappingAlbums),
          overlaps: this.calculateGroupOverlaps(overlappingAlbums)
        };

        duplicateGroups.push(group);
      }
    }

    return duplicateGroups;
  }

  calculateOverlap(setA, setB) {
    const intersection = new Set([...setA].filter(x => setB.has(x)));
    const union = new Set([...setA, ...setB]);

    const overlapCount = intersection.size;
    const overlapPercentage = ((overlapCount / Math.min(setA.size, setB.size)) * 100);

    return {
      overlapCount,
      overlapPercentage: Math.round(overlapPercentage * 100) / 100,
      intersectionSize: intersection.size,
      unionSize: union.size
    };
  }

  calculateGroupOverlaps(albums) {
    const overlaps = [];

    for (let i = 0; i < albums.length; i++) {
      for (let j = i + 1; j < albums.length; j++) {
        const overlapData = this.calculateOverlap(albums[i].assetIds, albums[j].assetIds);
        overlaps.push({
          albumA: albums[i],
          albumB: albums[j],
          ...overlapData
        });
      }
    }

    return overlaps.sort((a, b) => b.overlapPercentage - a.overlapPercentage);
  }

  countUniqueAssets(albums) {
    const allAssetIds = new Set();
    albums.forEach(album => {
      album.assetIds.forEach(id => allAssetIds.add(id));
    });
    return allAssetIds.size;
  }

  printDuplicateReport(duplicateGroups) {
    if (duplicateGroups.length === 0) {
      console.log(chalk.green('✅ No duplicate albums found!'));
      return;
    }

    console.log(chalk.yellow(`\n📊 Found ${duplicateGroups.length} groups of overlapping albums:\n`));

    duplicateGroups.forEach((group, groupIndex) => {
      console.log(chalk.cyan(`Group ${groupIndex + 1}:`));
      console.log(chalk.gray(`  Total unique assets: ${group.totalUniqueAssets}`));

      group.albums.forEach(album => {
        const assetCount = album.assets ? album.assets.length : 0;
        console.log(chalk.white(`  📁 "${album.albumName}" (${assetCount} assets)`));
      });

      console.log(chalk.gray('  Overlaps:'));
      group.overlaps.forEach(overlap => {
        console.log(chalk.gray(`    "${overlap.albumA.albumName}" ↔ "${overlap.albumB.albumName}": ${overlap.overlapCount} shared (${overlap.overlapPercentage}%)`));
      });

      console.log('');
    });
  }
}