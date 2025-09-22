import axios from 'axios';
import chalk from 'chalk';

export class ImmichClient {
  constructor(serverUrl, apiKey) {
    if (!serverUrl) {
      throw new Error('Server URL is required');
    }
    if (!apiKey) {
      throw new Error('API key is required');
    }

    this.serverUrl = serverUrl.replace(/\/$/, '');
    this.apiKey = apiKey;
    this.axios = axios.create({
      baseURL: `${this.serverUrl}/api`,
      headers: {
        'x-api-key': apiKey,
        'Content-Type': 'application/json'
      },
      timeout: 30000,
      validateStatus: (status) => status < 500
    });

    this.axios.interceptors.response.use(
      (response) => response,
      (error) => {
        if (error.code === 'ECONNREFUSED') {
          throw new Error(`Could not connect to Immich server at ${this.serverUrl}. Please check the URL and ensure the server is running.`);
        }
        if (error.response?.status === 401) {
          throw new Error('Authentication failed. Please check your API key.');
        }
        if (error.response?.status === 403) {
          throw new Error('Access forbidden. Your API key may not have the required permissions.');
        }
        if (error.response?.status === 404) {
          throw new Error('Resource not found. The API endpoint may have changed.');
        }
        throw error;
      }
    );
  }

  async testConnection() {
    try {
      await this.axios.get('/server-info/ping');
      return true;
    } catch (error) {
      console.error(chalk.red('Failed to connect to Immich server:'), error.message);
      return false;
    }
  }

  async getAllAlbums() {
    try {
      const response = await this.axios.get('/albums');
      return response.data;
    } catch (error) {
      console.error(chalk.red('Failed to fetch albums:'), error.message);
      throw error;
    }
  }

  async getAlbumAssets(albumId) {
    try {
      const response = await this.axios.get(`/albums/${albumId}`);
      return response.data.assets || [];
    } catch (error) {
      console.error(chalk.red(`Failed to fetch assets for album ${albumId}:`), error.message);
      throw error;
    }
  }

  async createAlbum(albumName, description = '') {
    this.validateAlbumName(albumName);

    try {
      const response = await this.axios.post('/albums', {
        albumName,
        description
      });
      return response.data;
    } catch (error) {
      console.error(chalk.red('Failed to create album:'), error.message);
      throw error;
    }
  }

  async addAssetsToAlbum(albumId, assetIds) {
    this.validateAlbumId(albumId);
    this.validateAssetIds(assetIds);

    try {
      const response = await this.axios.put(`/albums/${albumId}/assets`, {
        ids: assetIds
      });
      return response.data;
    } catch (error) {
      console.error(chalk.red(`Failed to add assets to album ${albumId}:`), error.message);
      throw error;
    }
  }

  async removeAssetsFromAlbum(albumId, assetIds) {
    try {
      const response = await this.axios.delete(`/albums/${albumId}/assets`, {
        data: { ids: assetIds }
      });
      return response.data;
    } catch (error) {
      console.error(chalk.red(`Failed to remove assets from album ${albumId}:`), error.message);
      throw error;
    }
  }

  async deleteAlbum(albumId) {
    try {
      await this.axios.delete(`/albums/${albumId}`);
      return true;
    } catch (error) {
      console.error(chalk.red(`Failed to delete album ${albumId}:`), error.message);
      throw error;
    }
  }

  async updateAlbum(albumId, updates) {
    try {
      const response = await this.axios.patch(`/albums/${albumId}`, updates);
      return response.data;
    } catch (error) {
      console.error(chalk.red(`Failed to update album ${albumId}:`), error.message);
      throw error;
    }
  }

  validateAlbumId(albumId) {
    if (!albumId || typeof albumId !== 'string') {
      throw new Error('Invalid album ID provided');
    }
  }

  validateAssetIds(assetIds) {
    if (!Array.isArray(assetIds)) {
      throw new Error('Asset IDs must be an array');
    }
    if (assetIds.length === 0) {
      throw new Error('At least one asset ID is required');
    }
    if (assetIds.some(id => !id || typeof id !== 'string')) {
      throw new Error('All asset IDs must be valid strings');
    }
  }

  validateAlbumName(albumName) {
    if (!albumName || typeof albumName !== 'string' || albumName.trim().length === 0) {
      throw new Error('Album name must be a non-empty string');
    }
    if (albumName.length > 255) {
      throw new Error('Album name must be less than 255 characters');
    }
  }
}