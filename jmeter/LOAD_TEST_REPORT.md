# CareNSafe JMeter Load Test Report

## Run setup

| Setting | Value |
| --- | ---: |
| Virtual users | 10 |
| Ramp-up | 10 seconds |
| Loops per user | 10 |
| Requests per loop | 4 |
| Total requests | 400 |
| Target | Local development app at `127.0.0.1:5173` |

This is a local baseline for read-only storefront and API requests. It does not include checkout, payment, or production infrastructure.

## Results

| Request | Samples | Average | Median | 95th percentile | 99th percentile | Maximum | Errors |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Storefront | 100 | 2 ms | 2 ms | 4 ms | 4 ms | 5 ms | 0% |
| API health | 100 | 1 ms | 2 ms | 3 ms | 4 ms | 4 ms | 0% |
| Product list | 100 | 49 ms | 47 ms | 51 ms | 145 ms | 196 ms | 0% |
| Value pack reviews | 100 | 95 ms | 90 ms | 136 ms | 167 ms | 186 ms | 0% |
| **Total** | **400** | **37 ms** | **5 ms** | **94 ms** | **147 ms** | **196 ms** | **0%** |

Reported total throughput was approximately **38 requests/second**.

## What the results say

All 400 requests succeeded. For this local run, the app handled 10 virtual users without request errors. Product-list and review calls took longer than the static storefront and health check. Their 99th-percentile response times were 145 ms and 167 ms respectively, so a small share of requests took longer than their typical response.

This is a baseline, not a production capacity estimate. Local hardware, MongoDB placement, Vite development mode, and the short test duration all affect the numbers.

## Recommended next steps

1. **Repeat the baseline** once with JMeter’s Clear All action first. Confirm the total is 400 and errors remain at 0%.
2. **Test a production-like build.** Run the built frontend and API with MongoDB in the same deployment shape you expect to use. Keep the same 10-user settings for comparison.
3. **Increase load in stages** on local or staging only: 20 users, then 50, then 100. Keep the 10-second ramp-up and 10 loops initially. Stop increasing if errors appear or response times rise sharply.
4. **Track the database-backed requests.** Watch `/api/products` and `/api/products/value-l/reviews` latency alongside MongoDB CPU, memory, and query timings. The current test does not show an urgent failure; it identifies these calls as the best places to watch as load grows.
5. **Set a target before tuning.** For example, choose a maximum acceptable 95th-percentile response time and error rate for your expected traffic. Compare each run against those targets instead of optimizing to a generic number.

Do not run a high-load test against the live shop or payment endpoints. Use a staging environment with test data for larger runs.
