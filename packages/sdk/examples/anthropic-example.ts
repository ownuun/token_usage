/**
 * Anthropic (Claude) Example with LifeToken SDK
 *
 * This example shows how to use the LifeToken-wrapped Anthropic client
 * to automatically track all message creation requests.
 */

import { LifeTokenAnthropic } from '../src';

async function main() {
  // Initialize the LifeToken Anthropic client
  const client = new LifeTokenAnthropic({
    apiKey: process.env.ANTHROPIC_API_KEY || '',
    trackingKey: process.env.LIFETOKEN_TRACKING_KEY || '',
    serverUrl: process.env.LIFETOKEN_SERVER_URL || 'https://api.lifetoken.com',
    projectTag: 'anthropic-example',
    customTags: ['demo', 'claude'],
  });

  console.log('Sending request to Anthropic...');

  try {
    // Make a message creation request
    // This will be automatically tracked by LifeToken
    const response = await client.messages.create({
      model: 'claude-3-5-sonnet-20241022',
      max_tokens: 100,
      messages: [
        {
          role: 'user',
          content: 'What is the meaning of life?',
        },
      ],
    });

    console.log('Response:', response.content[0].type === 'text' ? response.content[0].text : '');
    console.log('\nUsage:');
    console.log('- Input tokens:', response.usage.input_tokens);
    console.log('- Output tokens:', response.usage.output_tokens);
    console.log('\n✅ Request automatically tracked in LifeToken!');
  } catch (error) {
    console.error('Error:', error);
  }
}

main();
