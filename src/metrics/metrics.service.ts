import { Injectable } from '@nestjs/common';
import * as promClient from 'prom-client';

@Injectable()
export class MetricsService {
  private httpRequestDuration: promClient.Histogram<string>;
  private httpRequestTotal: promClient.Counter<string>;
  private httpRequestSize: promClient.Histogram<string>;
  private httpResponseSize: promClient.Histogram<string>;
  private activeConnections: promClient.Gauge<string>;
  private linksTotal: promClient.Counter<string>;
  private linksActive: promClient.Gauge<string>;

  constructor() {
    // HTTP Request Duration
    this.httpRequestDuration = new promClient.Histogram({
      name: 'http_request_duration_seconds',
      help: 'Duration of HTTP requests in seconds',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [0.001, 0.01, 0.1, 0.5, 1, 2, 5],
    });

    // HTTP Request Total
    this.httpRequestTotal = new promClient.Counter({
      name: 'http_requests_total',
      help: 'Total number of HTTP requests',
      labelNames: ['method', 'route', 'status_code'],
    });

    // HTTP Request Size
    this.httpRequestSize = new promClient.Histogram({
      name: 'http_request_size_bytes',
      help: 'Size of HTTP requests in bytes',
      labelNames: ['method', 'route'],
      buckets: [100, 1000, 10000, 100000, 1000000],
    });

    // HTTP Response Size
    this.httpResponseSize = new promClient.Histogram({
      name: 'http_response_size_bytes',
      help: 'Size of HTTP responses in bytes',
      labelNames: ['method', 'route', 'status_code'],
      buckets: [100, 1000, 10000, 100000, 1000000],
    });

    // Active Connections
    this.activeConnections = new promClient.Gauge({
      name: 'active_connections',
      help: 'Number of active connections',
      labelNames: ['type'],
    });

    // Links Total
    this.linksTotal = new promClient.Counter({
      name: 'links_total',
      help: 'Total number of links created',
      labelNames: ['action'],
    });

    // Active Links
    this.linksActive = new promClient.Gauge({
      name: 'links_active',
      help: 'Number of active links',
    });

    // Register default metrics (CPU, memory, etc.)
    promClient.collectDefaultMetrics();
  }

  // Record HTTP request metrics
  recordHttpRequest(
    method: string,
    route: string,
    statusCode: number,
    duration: number,
    requestSize: number,
    responseSize: number,
  ) {
    this.httpRequestDuration
      .labels(method, route, statusCode.toString())
      .observe(duration);
    this.httpRequestTotal
      .labels(method, route, statusCode.toString())
      .inc();
    this.httpRequestSize.labels(method, route).observe(requestSize);
    this.httpResponseSize
      .labels(method, route, statusCode.toString())
      .observe(responseSize);
  }

  // Record active connections
  setActiveConnections(type: string, count: number) {
    this.activeConnections.labels(type).set(count);
  }

  // Increment active connections
  incrementActiveConnections(type: string) {
    this.activeConnections.labels(type).inc();
  }

  // Decrement active connections
  decrementActiveConnections(type: string) {
    this.activeConnections.labels(type).dec();
  }

  // Record link operations
  recordLinkAction(action: string) {
    this.linksTotal.labels(action).inc();
  }

  // Set active links count
  setActiveLinksCount(count: number) {
    this.linksActive.set(count);
  }

  // Get all metrics
  getMetrics() {
    return promClient.register.metrics();
  }

  // Get metrics content type
  getMetricsContentType() {
    return promClient.register.contentType;
  }
}
