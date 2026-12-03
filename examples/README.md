# Example Test Reports

These sample files let you try Open Quality Hub without connecting your CI/CD pipeline.

## Quick Import

```bash
# 1. Get a JWT token
TOKEN=$(curl -s -X POST http://localhost:8080/api/v1/auth/login \
  -H 'Content-Type: application/json' \
  -d '{"email":"sarah.chen@demo.oqh","password":"Demo123!"}' \
  | jq -r '.accessToken')

# 2. Get a project ID
PROJECT_ID=$(curl -s http://localhost:8080/api/v1/projects?size=1 \
  -H "Authorization: Bearer $TOKEN" \
  | jq -r '.content[0].id')

# 3. Import JUnit XML
curl -X POST http://localhost:8080/api/v1/test-runs/import/junit \
  -H "Authorization: Bearer $TOKEN" \
  -F "projectId=$PROJECT_ID" \
  -F "name=Sample JUnit Run" \
  -F "file=@junit-sample.xml"

# 4. Import Playwright JSON
curl -X POST http://localhost:8080/api/v1/test-runs/import/playwright \
  -H "Authorization: Bearer $TOKEN" \
  -F "projectId=$PROJECT_ID" \
  -F "name=Sample Playwright Run" \
  -F "file=@playwright-sample.json"
```

## Files

| File | Format | Tests | Passed | Failed | Skipped |
|------|--------|-------|--------|--------|---------|
| `junit-sample.xml` | JUnit XML | 8 | 5 | 2 | 1 |
| `playwright-sample.json` | Playwright JSON | 5 | 4 | 1 | 0 |
