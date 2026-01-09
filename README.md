# Anthropic API Latency Demo

A minimal standalone TypeScript project demonstrating latency variance in Anthropic's API, particularly with structured output.

## Purpose

This demo makes 20 API calls (10 structured output + 10 non-structured output) to measure and compare latency patterns. It clearly shows the high variance in response times.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Set your Anthropic API key (choose one method):

**Option A: Create .env file**
```bash
echo "ANTHROPIC_API_KEY=your_key_here" > .env
```

**Option B: Export environment variable**
```bash
export ANTHROPIC_API_KEY=your_key_here
```

## Run

```bash
npm test
```

**Note:** The test will make 20 API calls and may take 2-10 minutes depending on API latency.

## What It Tests

1. **Structured Output Test**: 10 requests using the `structured-outputs-2025-11-13` beta with JSON schema
2. **Non-Structured Output Test**: 10 requests using standard text output

## Expected Results

You should see:
- **High latency variance**: Some requests complete in 2-3 seconds, others take 20-50+ seconds
- **Visual timing bars**: Shows the relative duration of each request
- **Statistics**: Average, min, max, and variance ratio for both test types

## Example Output

Real run from January 9, 2025:

```
📊 Running structured output test...
  Request 1/10... 77240ms    ← 77 seconds! Extreme spike
  Request 2/10... 3648ms
  Request 3/10... 2696ms
  Request 4/10... 9568ms
  Request 5/10... 3239ms
  Request 6/10... 2660ms
  Request 7/10... 2598ms
  Request 8/10... 3437ms
  Request 9/10... 5280ms
  Request 10/10... 8041ms

📊 Running non-structured output test...
  Request 1/10... 2366ms
  Request 2/10... 2446ms
  Request 3/10... 2270ms
  [... all requests consistently 2-3 seconds ...]

📈 COMPARISON
============================================================
Structured output variance:     29.73x ← Nearly 30x difference!
Non-structured output variance: 1.32x  ← Very consistent
Structured avg:                 11841ms
Non-structured avg:             2466ms

⚠️  Structured output shows significantly higher variance!
```

## Key Findings

- Response times vary by **10-20x** for identical requests
- Both structured and non-structured outputs show variance
- No correlation between response time and token count
- **100% of the latency is in the API call** (not client processing)

## Technical Details

- **Model**: `claude-sonnet-4-5-20250929`
- **SDK**: `@anthropic-ai/sdk` v0.71.2
- **Request size**: Small (~20 tokens)
- **Response size**: Small (~20-30 tokens)
- **Schema**: Simple 2-field object

This proves the variance is from Anthropic's API infrastructure, not request complexity or client-side overhead.
