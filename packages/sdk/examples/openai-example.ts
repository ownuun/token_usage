/**
 * OpenAI Example with LifeToken SDK
 *
 * This example shows how to use the LifeToken-wrapped OpenAI client
 * to automatically track all chat completion requests.
 */

import { LifeTokenOpenAI } from '../src';

async function main() {
  // Initialize the LifeToken OpenAI client
  const client = new LifeTokenOpenAI({
    apiKey: process.env.OPENAI_API_KEY || '',
    trackingKey: process.env.LIFETOKEN_TRACKING_KEY || '',
    serverUrl: process.env.LIFETOKEN_SERVER_URL || 'https://api.lifetoken.com',
    projectTag: 'openai-example',
    customTags: ['demo', 'gpt4'],
  });

  console.log('Sending request to OpenAI...');

  try {
    // Make a chat completion request
    // This will be automatically tracked by LifeToken
    const response = await client.chat.completions.create({
      model: 'gpt-4',
      messages: [
        {
          role: 'user',
          content: 'What is the meaning of life?',
        },
      ],
      max_tokens: 100,
    });

    console.log('Response:', response.choices[0].message.content);
    console.log('\nUsage:');
    console.log('- Prompt tokens:', response.usage?.prompt_tokens);
    console.log('- Completion tokens:', response.usage?.completion_tokens);
    console.log('- Total tokens:', response.usage?.total_tokens);
    console.log('\n✅ Request automatically tracked in LifeToken!');
  } catch (error) {
    console.error('Error:', error);
  }
}

main();
