import Anthropic from '@anthropic-ai/sdk';
import { config } from 'dotenv';

// Load environment variables from .env file
config();

const MODEL = 'claude-sonnet-4-5-20250929';
const ITERATIONS = 10;

interface TimingResult {
  iteration: number;
  duration: number;
  inputTokens: number;
  outputTokens: number;
}

interface TestResults {
  type: string;
  timings: TimingResult[];
  avgDuration: number;
  minDuration: number;
  maxDuration: number;
  variance: number;
}

async function testStructuredOutput(client: Anthropic, iteration: number): Promise<TimingResult> {
  const startTime = Date.now();
  
  const response = await client.beta.messages.create({
    model: MODEL,
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: 'Say hello in a friendly way.',
      },
    ],
    betas: ['structured-outputs-2025-11-13'],
    output_format: {
      type: 'json_schema',
      schema: {
        type: 'object',
        properties: {
          greeting: {
            type: 'string',
            description: 'A friendly greeting',
          },
          language: {
            type: 'string',
            description: 'The language of the greeting',
          },
        },
        required: ['greeting', 'language'],
        additionalProperties: false,
      },
    },
  });
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  return {
    iteration,
    duration,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}

async function testNonStructuredOutput(client: Anthropic, iteration: number): Promise<TimingResult> {
  const startTime = Date.now();
  
  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 256,
    messages: [
      {
        role: 'user',
        content: 'Say hello in a friendly way.',
      },
    ],
  });
  
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  return {
    iteration,
    duration,
    inputTokens: response.usage.input_tokens,
    outputTokens: response.usage.output_tokens,
  };
}

function analyzeResults(timings: TimingResult[], type: string): TestResults {
  const durations = timings.map(t => t.duration);
  const avgDuration = durations.reduce((a, b) => a + b, 0) / durations.length;
  const minDuration = Math.min(...durations);
  const maxDuration = Math.max(...durations);
  const variance = maxDuration / minDuration;
  
  return {
    type,
    timings,
    avgDuration,
    minDuration,
    maxDuration,
    variance,
  };
}

function printResults(results: TestResults) {
  console.log(`\n${'='.repeat(60)}`);
  console.log(`${results.type}`);
  console.log('='.repeat(60));
  
  console.log('\nIndividual timings:');
  results.timings.forEach(t => {
    const bar = '█'.repeat(Math.floor(t.duration / 100));
    console.log(
      `  Run ${t.iteration.toString().padStart(2)}: ${t.duration.toString().padStart(6)}ms ${bar}`
    );
  });
  
  console.log('\nStatistics:');
  console.log(`  Average:  ${results.avgDuration.toFixed(0)}ms`);
  console.log(`  Minimum:  ${results.minDuration}ms`);
  console.log(`  Maximum:  ${results.maxDuration}ms`);
  console.log(`  Variance: ${results.variance.toFixed(2)}x (max/min)`);
  
  if (results.variance > 5) {
    console.log(`  ⚠️  HIGH VARIANCE DETECTED! (${results.variance.toFixed(2)}x difference)`);
  }
  
  console.log('='.repeat(60));
}

async function main() {
  const apiKey = process.env.ANTHROPIC_API_KEY;
  
  if (!apiKey) {
    console.error('❌ Error: ANTHROPIC_API_KEY environment variable not set');
    console.error('Please set it using: export ANTHROPIC_API_KEY=your_key_here');
    process.exit(1);
  }
  
  const client = new Anthropic({ apiKey });
  
  console.log('🔬 Anthropic API Latency Demo');
  console.log(`Model: ${MODEL}`);
  console.log(`Iterations per test: ${ITERATIONS}`);
  console.log('\nThis will make 20 API calls total (10 structured + 10 non-structured)');
  console.log('Please wait...\n');
  
  // Test 1: Structured Output
  console.log('📊 Running structured output test...');
  const structuredTimings: TimingResult[] = [];
  for (let i = 1; i <= ITERATIONS; i++) {
    process.stdout.write(`  Request ${i}/${ITERATIONS}...`);
    const result = await testStructuredOutput(client, i);
    structuredTimings.push(result);
    console.log(` ${result.duration}ms`);
  }
  
  // Test 2: Non-Structured Output
  console.log('\n📊 Running non-structured output test...');
  const nonStructuredTimings: TimingResult[] = [];
  for (let i = 1; i <= ITERATIONS; i++) {
    process.stdout.write(`  Request ${i}/${ITERATIONS}...`);
    const result = await testNonStructuredOutput(client, i);
    nonStructuredTimings.push(result);
    console.log(` ${result.duration}ms`);
  }
  
  // Analyze and print results
  const structuredResults = analyzeResults(structuredTimings, 'STRUCTURED OUTPUT RESULTS');
  const nonStructuredResults = analyzeResults(nonStructuredTimings, 'NON-STRUCTURED OUTPUT RESULTS');
  
  printResults(structuredResults);
  printResults(nonStructuredResults);
  
  // Comparison
  console.log('\n📈 COMPARISON');
  console.log('='.repeat(60));
  console.log(`Structured output variance:     ${structuredResults.variance.toFixed(2)}x`);
  console.log(`Non-structured output variance: ${nonStructuredResults.variance.toFixed(2)}x`);
  console.log(`Structured avg:                 ${structuredResults.avgDuration.toFixed(0)}ms`);
  console.log(`Non-structured avg:             ${nonStructuredResults.avgDuration.toFixed(0)}ms`);
  
  if (structuredResults.variance > nonStructuredResults.variance * 1.5) {
    console.log('\n⚠️  Structured output shows significantly higher variance!');
  } else if (nonStructuredResults.variance > structuredResults.variance * 1.5) {
    console.log('\n⚠️  Non-structured output shows significantly higher variance!');
  } else {
    console.log('\n✓ Both modes show similar variance patterns');
  }
  
  console.log('='.repeat(60));
  console.log('\n✅ Demo complete!');
}

main().catch(error => {
  console.error('❌ Error:', error.message);
  process.exit(1);
});
