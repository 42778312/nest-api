import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { MetricsService } from './metrics.service.js';

@Injectable()
export class MetricsMiddleware implements NestMiddleware {
  constructor(private readonly metricsService: MetricsService) {}

  use(req: Request, res: Response, next: NextFunction) {
    const start = Date.now();
    const requestSize = req.headers['content-length'] || 0;

    // Get the route from the request
    const route = req.route?.path || req.path;
    const method = req.method;

    // Intercept the response
    const originalSend = res.send;

    res.send = function (data: any) {
      const duration = (Date.now() - start) / 1000;
      const statusCode = res.statusCode;
      const responseSize = Buffer.byteLength(JSON.stringify(data || ''));

      this.metricsService.recordHttpRequest(
        method,
        route,
        statusCode,
        duration,
        Number(requestSize),
        responseSize,
      );

      return originalSend.call(this, data);
    }.bind(this);

    next();
  }
}
