# CareNSafe JMeter test

`carensafe-readonly.jmx` checks the storefront and three public GET endpoints. Its default load is 5 virtual users, a 10-second ramp-up, and 10 iterations (200 requests total). It does not submit orders or contact Razorpay.

`carensafe-home-reviews.jmx` separately tests the single homepage reviews endpoint with 80 users, a 10-second ramp-up, and 10 loops (800 samples). Use this plan to measure the homepage review request without mixing it into the general read-only baseline.

## Start the app

1. Make sure MongoDB is running and the project `.env` has a valid `MONGO_URI`.
2. In the project root, start the app with `npm run dev`.
3. Confirm the Vite page is available at `http://127.0.0.1:5173` and the API is running on port `3001`.

The dev server proxies `/api` requests to port 3001. The app seeds its product catalog when it connects to MongoDB.

## Run in JMeter GUI

Open JMeter, choose **File → Open**, and select `jmeter/carensafe-readonly.jmx`. Start with the default settings and review **Summary Report** and **Aggregate Report**. You can change thread count, ramp-up, and loop count in the Thread Group before starting.

## Run in the terminal

From the project root:

```bash
jmeter -n -t jmeter/carensafe-readonly.jmx \
  -l /tmp/carensafe-load.jtl \
  -Jthreads=5 -Jramp=10 -Jloops=10 \
  -Jhost=127.0.0.1 -Jport=5173 -Jprotocol=http
```

For a small smoke run, use `-Jthreads=1 -Jramp=1 -Jloops=1`. Increase load gradually and run only against a local or staging environment you control. JMeter result files contain request and timing metadata; the plan does not save response bodies.

To run the homepage reviews test in non-GUI mode:

```bash
jmeter -n -t jmeter/carensafe-home-reviews.jmx \
  -l /tmp/carensafe-home-reviews.jtl \
  -Jthreads=80 -Jramp=10 -Jloops=10 \
  -Jhost=127.0.0.1 -Jport=5173 -Jprotocol=http
```
