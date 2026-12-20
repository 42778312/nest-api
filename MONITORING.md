# Prometheus & Grafana Monitoring Setup

This guide explains how to monitor your NestJS API using Prometheus and Grafana.

## Architecture Overview

```
┌─────────────────┐
│   NestJS API    │ Exposes metrics at /metrics
└────────┬────────┘
         │
         │ Scrapes every 5s
         ▼
┌──────────────────┐
│   Prometheus     │ Stores time-series data
└────────┬─────────┘
         │
         │ Query
         ▼
┌──────────────────┐
│    Grafana       │ Visualizes data
└──────────────────┘
```

## Quick Start

### 1. Install Dependencies

Add prom-client to your project:

```bash
npm install prom-client
```

### 2. Start Monitoring Stack

```bash
# Start all services including Prometheus and Grafana
docker-compose up -d
```

### 3. Access Services

- **API:** http://localhost:3000
- **Metrics Endpoint:** http://localhost:3000/metrics
- **Prometheus:** http://localhost:9090
- **Grafana:** http://localhost:3001
  - Default credentials: admin / admin

## Metrics Available

### HTTP Metrics

#### Request Rate
```promql
rate(http_requests_total[5m])
```
Shows how many HTTP requests are being processed per second over a 5-minute window.

#### Request Duration
```promql
histogram_quantile(0.95, rate(http_request_duration_seconds_bucket[5m]))
```
Shows 95th percentile response time (p95). Also available: p50, p99.

#### Request/Response Size
```promql
http_request_size_bytes
http_response_size_bytes
```
Monitors bandwidth usage.

#### Status Code Distribution
```promql
http_requests_total{status_code=~"2.."}  # Success
http_requests_total{status_code=~"4.."}  # Client errors
http_requests_total{status_code=~"5.."}  # Server errors
```

### Process Metrics

#### Memory Usage
```promql
process_resident_memory_bytes  # Actual memory in use
process_virtual_memory_bytes   # Total virtual memory
```

#### CPU Usage
```promql
rate(process_cpu_seconds_total[5m])  # CPU time in seconds
```

#### Uptime
```promql
process_uptime_seconds
```

### Application-Specific Metrics

#### Links Operations
```promql
links_total{action="create"}    # Links created
links_total{action="update"}    # Links updated
links_total{action="delete"}    # Links deleted
links_active                     # Current active links count
```

#### Active Connections
```promql
active_connections{type="http"}
active_connections{type="database"}
```

## Grafana Dashboards

### Pre-configured Dashboards

**NestJS API Overview** (uid: nest-api-overview)
- HTTP Request Rate
- Total HTTP Requests (5m)
- Response Time Percentiles (p50, p95, p99)
- Response Status Codes
- Process Memory Usage
- Process CPU Usage

### Creating Custom Dashboards

1. Go to Grafana: http://localhost:3001
2. Click **+ > Dashboard**
3. Click **Add a new panel**
4. Select Prometheus as datasource
5. Enter a Prometheus query
6. Configure visualization
7. Save dashboard

### Common Dashboard Queries

**Request Rate by Endpoint**
```promql
sum(rate(http_requests_total[5m])) by (route)
```

**Error Rate**
```promql
sum(rate(http_requests_total{status_code=~"5.."}[5m])) by (route) /
sum(rate(http_requests_total[5m])) by (route)
```

**P95 Latency by Endpoint**
```promql
histogram_quantile(0.95, 
  sum(rate(http_request_duration_seconds_bucket[5m])) by (route, le)
)
```

**Memory Trend**
```promql
process_resident_memory_bytes / 1024 / 1024  # in MB
```

**Requests in Flight**
```promql
active_connections
```

## Prometheus Queries (PromQL)

### Query Basics

**Instant Vector** (current value)
```promql
http_requests_total
```

**Range Vector** (over time)
```promql
http_requests_total[5m]
```

**Rate** (per second)
```promql
rate(http_requests_total[5m])
```

**Increase** (total growth)
```promql
increase(http_requests_total[5m])
```

**Aggregation**
```promql
sum(http_requests_total) by (route)      # Sum by route
count(http_requests_total) by (status)   # Count by status
avg(http_request_duration_seconds)       # Average duration
```

### Useful Queries

**API Health Check**
```promql
up{job="nest-api"}
```

**Error Rate %**
```promql
(sum(rate(http_requests_total{status_code=~"5.."}[5m])) /
 sum(rate(http_requests_total[5m]))) * 100
```

**Top 5 Slowest Endpoints**
```promql
topk(5, histogram_quantile(0.95, 
  sum(rate(http_request_duration_seconds_bucket[5m])) by (route, le)
))
```

**Memory Usage Forecast**
```promql
predict_linear(process_resident_memory_bytes[1h], 3600)
```

## Alerting Setup

### Create Alerts in Prometheus

Edit `prometheus.yml` to add alert rules:

```yaml
rule_files:
  - "alerts.yml"
```

Create `alerts.yml`:

```yaml
groups:
  - name: api_alerts
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status_code=~"5.."}[5m])) by (job) /
          sum(rate(http_requests_total[5m])) by (job) > 0.05
        for: 5m
        annotations:
          summary: "High error rate detected"
          description: "Error rate > 5% for {{ $labels.job }}"

      - alert: HighLatency
        expr: |
          histogram_quantile(0.95, 
            sum(rate(http_request_duration_seconds_bucket[5m])) by (le)
          ) > 1
        for: 5m
        annotations:
          summary: "High latency detected"

      - alert: HighMemoryUsage
        expr: |
          process_resident_memory_bytes / 1024 / 1024 > 500
        for: 5m
        annotations:
          summary: "High memory usage"
```

## Performance Monitoring

### Key Metrics to Watch

| Metric | Good | Warning | Critical |
|--------|------|---------|----------|
| Error Rate | < 1% | 1-5% | > 5% |
| p95 Latency | < 100ms | 100-500ms | > 500ms |
| Memory Usage | < 60% | 60-80% | > 80% |
| CPU Usage | < 50% | 50-80% | > 80% |
| Disk Usage | < 70% | 70-85% | > 85% |

### Response Time Thresholds

```promql
# Alert if p95 latency > 500ms
histogram_quantile(0.95, 
  rate(http_request_duration_seconds_bucket[5m])
) > 0.5
```

## Troubleshooting

### No Metrics Appearing

1. Check if API is running:
   ```bash
   curl http://localhost:3000/metrics
   ```

2. Verify Prometheus is scraping:
   - Go to http://localhost:9090/targets
   - Check if nest-api target shows "UP"

3. Check Prometheus logs:
   ```bash
   docker-compose logs prometheus
   ```

### Grafana Not Showing Data

1. Verify Prometheus datasource:
   - Settings > Data sources > Prometheus
   - Click "Test" button

2. Check dashboard queries:
   - Edit panel > Query tab
   - Run query in Prometheus directly

3. Check time range:
   - Select appropriate time range (last 1h, 6h, etc.)

### Docker Issues

```bash
# Check service status
docker-compose ps

# View logs
docker-compose logs prometheus
docker-compose logs grafana

# Restart services
docker-compose restart prometheus grafana

# Rebuild containers
docker-compose down
docker-compose build --no-cache
docker-compose up -d
```

## Best Practices

### Naming Conventions

- **Gauge:** Current value (e.g., `memory_usage_bytes`)
- **Counter:** Always increases (e.g., `requests_total`)
- **Histogram:** Request/response distribution (e.g., `request_duration_seconds`)

### Cardinality Management

Avoid high cardinality labels:
```promql
# BAD: Unbounded labels
http_requests_total{user_id="..."}

# GOOD: Bounded labels
http_requests_total{method="GET", status_code="200"}
```

### Storage Management

Prometheus default retention is 15 days. Adjust in prometheus.yml:

```yaml
command:
  - '--storage.tsdb.retention.time=30d'  # 30 days retention
```

### Dashboard Organization

Group dashboards by:
1. Overview/Summary
2. Detailed metrics per component
3. Performance trends
4. Error analysis

## Advanced Topics

### Custom Metrics in Your Code

The metrics are already integrated! To record custom metrics:

```typescript
constructor(private metricsService: MetricsService) {}

// Record a link creation
onCreateLink() {
  this.metricsService.recordLinkAction('create');
  this.metricsService.setActiveLinksCount(newCount);
}
```

### Exporting Data

**Export to file:**
```bash
curl http://localhost:9090/api/v1/export > metrics.json
```

**PromQL HTTP API:**
```bash
curl 'http://localhost:9090/api/v1/query?query=up'
```

### Integration with External Services

- **Email Alerts:** Configure Alertmanager
- **Slack Notifications:** Use Alertmanager webhooks
- **Custom Webhooks:** Send alerts to your endpoint

## Security Considerations

### Prometheus

- Not exposed publicly in this setup
- Access through internal Docker network
- In production, use reverse proxy + authentication

### Grafana

- Default credentials: admin/admin
- Change immediately in production
- Use LDAP/OAuth for enterprise

### Data Privacy

- Metrics don't contain sensitive data by design
- Review custom metrics before adding
- Use label filtering for compliance

## Useful Resources

- [Prometheus Documentation](https://prometheus.io/docs/)
- [PromQL Query Language](https://prometheus.io/docs/prometheus/latest/querying/basics/)
- [Grafana Documentation](https://grafana.com/docs/grafana/latest/)
- [NestJS Metrics Integration](https://docs.nestjs.com/recipes/terminus)

## Support

For issues:
1. Check logs: `docker-compose logs`
2. Verify connectivity: `curl http://localhost:9090`
3. Test queries in Prometheus UI: http://localhost:9090
4. Review dashboard JSON for errors
