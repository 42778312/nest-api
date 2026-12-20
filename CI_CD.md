# GitHub CI/CD Pipeline

This project includes a comprehensive GitHub Actions CI/CD pipeline for automated testing, building, and deployment.

## Pipeline Overview

### Workflows

#### 1. **CI Pipeline** (`.github/workflows/ci.yml`)
Runs on: Pull requests and pushes to `main` and `develop` branches

**Jobs:**
- **Lint & Code Quality** - Runs ESLint and Prettier checks
- **Tests** - Runs unit tests and generates coverage reports
- **Build Docker Image** - Builds and optionally pushes Docker image
- **Security Scan** - Trivy vulnerability scanning
- **Docker Test** - Tests the Docker build
- **All Checks Passed** - Final validation gate

#### 2. **CD Pipeline** (`.github/workflows/cd.yml`)
Runs on: Pushes to `main` branch and tag pushes

**Jobs:**
- **Build and Push Docker Image** - Builds and pushes to container registry
- **Notify Deployment** - Sends deployment notifications

#### 3. **E2E Tests** (`.github/workflows/e2e-tests.yml`)
Runs on: Pull requests and pushes to `main` branch

**Jobs:**
- **E2E Tests** - Runs end-to-end tests with PostgreSQL and Redis

## Setup Instructions

### 1. GitHub Container Registry (GHCR)

The pipeline uses GitHub Container Registry by default. No additional setup is required as it uses `GITHUB_TOKEN` for authentication.

### 2. Enable Status Checks (Optional)

To require all checks to pass before merging:

1. Go to **Settings > Branches**
2. Click **Add rule** under Branch protection rules
3. Set branch name pattern to `main`
4. Enable:
   - ✅ Require status checks to pass before merging
   - ✅ Require code reviews before merging
   - ✅ Dismiss stale pull request approvals when new commits are pushed

### 3. Configure Secrets (Optional)

If you want to push to a private registry or use additional services:

1. Go to **Settings > Secrets and variables > Actions**
2. Click **New repository secret**
3. Add required secrets (e.g., `DOCKER_USERNAME`, `DOCKER_PASSWORD`)

### 4. Node.js Cache

The pipeline automatically caches `node_modules` using `npm ci` for faster builds.

## Pipeline Workflow

### On Pull Request

```
PR Created
    ↓
Lint & Code Quality Check
    ↓
Run Tests
    ├─ Unit Tests
    ├─ Coverage Report
    └─ Codecov Upload
    ↓
Build Docker Image (without push)
    ↓
Security Scan (Trivy)
    ↓
Docker Test
    ↓
✅ All Checks Passed (Gate)
    ↓
Ready for Review
```

### On Merge to Main

```
Commit to Main
    ↓
CI Pipeline (same as PR)
    ↓
CD Pipeline Triggers
    ├─ Build Docker Image
    ├─ Tag as "latest"
    ├─ Push to GHCR
    └─ Notify Deployment
    ↓
✅ Deployment Complete
```

## Available Actions

### Manual Workflow Dispatch (Optional)

You can manually trigger workflows:

1. Go to **Actions** tab
2. Select desired workflow
3. Click **Run workflow**

## Docker Image Tags

Images are tagged automatically based on the git event:

- **Branch:** `ghcr.io/username/repo:branch-name`
- **Tag:** `ghcr.io/username/repo:v1.2.3`
- **SHA:** `ghcr.io/username/repo:branch-abc123def`
- **Latest:** `ghcr.io/username/repo:latest` (only on main)

## Environment Variables

The following env vars are available in workflows:

```yaml
REGISTRY: ghcr.io
IMAGE_NAME: ${{ github.repository }}
```

## Customization

### Add More Test Commands

Edit `ci.yml` and add to the **Run Tests** job:

```yaml
- name: Run Integration Tests
  run: npm run test:integration
```

### Change Node.js Version

Edit all workflow files and change:

```yaml
node-version: '22'
```

### Customize Docker Build

Edit `ci.yml` and `cd.yml` in the `Build Docker Image` step:

```yaml
with:
  context: .
  dockerfile: Dockerfile.prod  # Change dockerfile
  build-args: BUILD_DATE=2024
```

### Add Notifications

Add a notification step (Slack, Discord, etc.):

```yaml
- name: Notify Slack
  uses: 8398a7/action-slack@v3
  with:
    status: ${{ job.status }}
    text: 'Deployment ${{ job.status }}'
    webhook_url: ${{ secrets.SLACK_WEBHOOK }}
```

## Troubleshooting

### Lint Checks Failing

```bash
# Format code locally
npm run format

# Fix linting issues
npm run lint -- --fix
```

### Tests Failing

```bash
# Run tests locally
npm test

# Run with coverage
npm run test:cov

# Debug tests
npm run test:debug
```

### Docker Build Failing

```bash
# Build locally
docker build -t nest-api:test .

# Check Dockerfile
docker run --rm nest-api:test npm run build
```

### Cache Issues

The GitHub Actions cache can be manually cleared:

1. Go to **Actions** tab
2. Click **Clear caches**

Or add to workflow to skip cache:

```yaml
uses: docker/build-push-action@v5
with:
  cache-from: type=gha,ignore-error=true
```

## Security

### Best Practices

1. **Secrets**: Never commit secrets, use GitHub Secrets
2. **Permissions**: Workflow uses minimal required permissions
3. **SARIF Upload**: Security scan results uploaded to GitHub Security tab
4. **Token**: Uses `GITHUB_TOKEN` which is auto-generated and scoped

### Code Scanning

Trivy vulnerability scanner runs on each build. Results appear in:
- **Security > Code scanning alerts**

## Performance Tips

1. **Cache Strategy**: Pipeline caches Docker layers and npm modules
2. **Parallel Jobs**: Jobs run in parallel (lint, test) to save time
3. **Fast Fail**: Pipeline stops on first failure
4. **Buildx**: Uses Docker Buildx for faster multi-platform builds

## Logs and Artifacts

### Accessing Logs

1. Go to **Actions** tab
2. Click on workflow run
3. Click job to see logs

### Downloading Artifacts

E2E test results are stored for 30 days:

1. Go to workflow run
2. Scroll to **Artifacts** section
3. Download `e2e-test-results`

## GitHub Status Page

Your project's status badge shows pipeline status:

```markdown
![CI Status](https://github.com/username/repo/workflows/CI%20Pipeline/badge.svg)
```

## Next Steps

1. Create a pull request and watch the pipeline run
2. Monitor the build status in the **Checks** section
3. Review any failed checks and push fixes
4. Merge when all checks pass
5. Verify deployment to main branch

## Support

For GitHub Actions documentation, visit:
- [GitHub Actions Docs](https://docs.github.com/en/actions)
- [Workflow Syntax](https://docs.github.com/en/actions/using-workflows/workflow-syntax-for-github-actions)
- [Environment Variables](https://docs.github.com/en/actions/learn-github-actions/environment-variables)
