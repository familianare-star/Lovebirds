import { request } from 'undici';
import { env } from '../config/env';

export class GeocodingService {
  private readonly baseUrl = env.NOMINATIM_BASE_URL;

  async geocode(address: string) {
    const url = new URL('/search', this.baseUrl);
    url.searchParams.set('format', 'json');
    url.searchParams.set('limit', '1');
    url.searchParams.set('q', address);
    const response = await request(url, {
      headers: {
        'User-Agent': 'Lovebirds/1.0',
      },
    });
    const body = (await response.body.json()) as Array<{
      lat: string;
      lon: string;
      display_name: string;
    }>;
    if (!body.length) {
      return null;
    }
    return {
      latitude: Number(body[0].lat),
      longitude: Number(body[0].lon),
      label: body[0].display_name,
    };
  }
}
