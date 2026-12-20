import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { MetricsService } from './metrics.service.js';

@Controller('metrics')
export class MetricsController {
  constructor(private readonly metricsService: MetricsService) {}

  @Get()
  getMetrics(@Res() res: Response) {
    res.set('Content-Type', this.metricsService.getMetricsContentType());
    res.send(this.metricsService.getMetrics());
  }
}
