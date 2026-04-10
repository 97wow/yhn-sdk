/**
 * y.hn SDK — Official TypeScript/JavaScript SDK
 * The shortest URL shortener: https://y.hn
 *
 * @example
 * ```ts
 * import { YHN } from '@yhn/sdk'
 * const yhn = new YHN('your-api-key')
 * const link = await yhn.shorten('https://example.com')
 * console.log(link.shortUrl) // y.hn/abc
 * ```
 */

export interface YHNConfig {
  apiKey: string
  baseUrl?: string
}

export interface ShortenOptions {
  url: string
  customSlug?: string
  password?: string
  expiresAt?: string
  maxClicks?: number
  ogTitle?: string
  ogDescription?: string
  ogImage?: string
  tagIds?: string[]
}

export interface ShortLink {
  id: string
  shortUrl: string
  slug: string
  targetUrl: string
}

export interface LinkDetails {
  id: string
  slug: string
  targetUrl: string
  clicks: number
  title: string | null
  createdAt: string
  expiresAt: string | null
  archived: boolean
  suspicious: boolean
}

export interface LinkStats {
  totalClicks: number
  uniqueClicks: number
  growthRate: number
  clicksOverTime: { date: string; clicks: number }[]
  countries: { country: string; clicks: number }[]
  cities: { city: string; clicks: number }[]
  devices: { device: string; clicks: number }[]
  browsers: { browser: string; clicks: number }[]
  os: { os: string; clicks: number }[]
  referrers: { referrer: string; clicks: number }[]
  languages: { language: string; clicks: number }[]
  hourlyDistribution: { hour: number; clicks: number }[]
}

export interface LinkListResponse {
  links: LinkDetails[]
  total: number
  page: number
  totalPages: number
}

export class YHNError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'YHNError'
    this.status = status
  }
}

export class YHN {
  private apiKey: string
  private baseUrl: string

  constructor(config: string | YHNConfig) {
    if (typeof config === 'string') {
      this.apiKey = config
      this.baseUrl = 'https://y.hn'
    } else {
      this.apiKey = config.apiKey
      this.baseUrl = config.baseUrl || 'https://y.hn'
    }
  }

  private async request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const res = await fetch(`${this.baseUrl}/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.apiKey}`,
      },
      ...(body ? { body: JSON.stringify(body) } : {}),
    })

    if (!res.ok) {
      const data = await res.json().catch(() => ({ error: 'Unknown error' }))
      throw new YHNError(data.error || `HTTP ${res.status}`, res.status)
    }

    return res.json()
  }

  /**
   * Create a short link
   * @example
   * const link = await yhn.shorten('https://example.com')
   * const custom = await yhn.shorten({ url: 'https://example.com', customSlug: 'my-link' })
   */
  async shorten(urlOrOptions: string | ShortenOptions): Promise<ShortLink> {
    const body = typeof urlOrOptions === 'string'
      ? { url: urlOrOptions }
      : urlOrOptions
    return this.request('POST', '/links', body)
  }

  /**
   * Get all your links (paginated)
   */
  async list(options?: { page?: number; limit?: number; search?: string }): Promise<LinkListResponse> {
    const params = new URLSearchParams()
    if (options?.page) params.set('page', String(options.page))
    if (options?.limit) params.set('limit', String(options.limit))
    if (options?.search) params.set('search', options.search)
    return this.request('GET', `/links?${params}`)
  }

  /**
   * Get link details by ID
   */
  async get(linkId: string): Promise<LinkDetails> {
    return this.request('GET', `/links/${linkId}`)
  }

  /**
   * Update a link
   */
  async update(linkId: string, data: Partial<ShortenOptions>): Promise<LinkDetails> {
    return this.request('PUT', `/links/${linkId}`, data)
  }

  /**
   * Delete a link
   */
  async delete(linkId: string): Promise<void> {
    await this.request('DELETE', `/links/${linkId}`)
  }

  /**
   * Get click analytics for a link
   */
  async stats(linkId: string, days = 30): Promise<LinkStats> {
    return this.request('GET', `/links/${linkId}/stats?days=${days}`)
  }

  /**
   * Generate a QR code for a link
   */
  async qr(linkId: string): Promise<{ qrDataUrl: string }> {
    return this.request('GET', `/links/${linkId}/qr`)
  }

  /**
   * Create multiple links at once
   */
  async bulkShorten(urls: string[]): Promise<ShortLink[]> {
    return this.request('POST', '/links/bulk', { urls })
  }
}

export default YHN
