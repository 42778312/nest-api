import { Injectable, NestMiddleware } from '@nestjs/common';
import type { Request, Response, NextFunction } from 'express';
import { MetricsService } from './metrics.service.js';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly metricsService: MetricsService) {}

  use(req: Request, res: Response, next: NextFunction): void {
    const start = Date.now();
    const requestSize = req.headers['content-length'] || 0;
    const route = req.route?.path || req.path;
    const method = req.method;
    const metricsService = this.metricsService;

    const originalSend = res.send.bind(res);

    res.send = ((data: any) => {
      const duration = (Date.now() - start) / 1000;
      const statusCode = res.statusCode;
      const responseSize = Buffer.byteLength(JSON.stringify(data || ''));

      metricsService.recordHttpRequest(
        method,
        route,
        statusCode,
        duration,
        Number(requestSize),
        responseSize,
      );

      return originalSend(data);
    }) as typeof res.send;

    next();
  }
}
