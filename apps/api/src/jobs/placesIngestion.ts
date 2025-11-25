import { mapsClient } from '../config/clients';
import { PLACES_CITIES, PLACE_CATEGORIES } from '../config/placesIngestion';
import { env } from '../config/env';
import { logger } from '../utils/logger';

export class PlacesIngestionJob {
  private inProgress = false;

  async runBatch(categoryKey: keyof typeof PLACE_CATEGORIES) {
    if (this.inProgress) {
      const error = new Error('Ingestion already running');
      (error as any).status = 409;
      throw error;
    }
    this.inProgress = true;
    try {
      for (const city of PLACES_CITIES) {
        for (const query of PLACE_CATEGORIES[categoryKey]) {
          await this.fetchPlaces(`${query} in ${city}`);
        }
      }
    } finally {
      this.inProgress = false;
    }
  }

  private async fetchPlaces(query: string) {
    logger.info({ query }, 'Fetching Google Places results');
    await mapsClient.textSearch({
      params: {
        query,
        key: env.GOOGLE_PLACES_API_KEY,
      },
    });
  }
}
