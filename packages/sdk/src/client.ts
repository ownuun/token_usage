import type { RequestMetadata, TrackingResponse } from './types';

/**
 * LifeToken API client for sending tracking data
 */
export class LifeTokenClient {
  private serverUrl: string;
  private trackingKey: string;
  private timeout: number;

  constructor(serverUrl: string, trackingKey: string, timeout: number = 5000) {
    this.serverUrl = serverUrl;
    this.trackingKey = trackingKey;
    this.timeout = timeout;
  }

  /**
   * Send request metadata to LifeToken server
   * This is a fire-and-forget operation that logs errors but doesn't throw
   */
  async sendRequest(metadata: RequestMetadata): Promise<void> {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), this.timeout);

      const response = await fetch(`${this.serverUrl}/api/requests`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.trackingKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(metadata),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }));
        console.warn(
          `LifeToken tracking failed: ${response.status} ${response.statusText}`,
          errorData
        );
      }
    } catch (error) {
      // Log error but don't throw - tracking failures shouldn't break the main application
      if (error instanceof Error) {
        if (error.name === 'AbortError') {
          console.warn(`LifeToken tracking timed out after ${this.timeout}ms`);
        } else {
          console.warn('LifeToken tracking error:', error.message);
        }
      } else {
        console.warn('LifeToken tracking error:', error);
      }
    }
  }

  /**
   * Send request metadata asynchronously without blocking
   * Returns immediately, tracking happens in background
   */
  sendRequestAsync(metadata: RequestMetadata): void {
    this.sendRequest(metadata).catch(() => {
      // Errors already logged in sendRequest
    });
  }
}
