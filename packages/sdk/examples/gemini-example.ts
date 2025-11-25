/**
 * Google Gemini Example with LifeToken SDK
 *
 * This example shows how to use the LifeToken-wrapped Gemini client
 * to automatically track all content generation requests.
 */

import { LifeTokenGemini } from '../src';

async function main() {
  // Initialize the LifeToken Gemini client
  const client = new LifeTokenGemini(
    {
      apiKey: process.env.GEMINI_API_KEY || '',
      trackingKey: process.env.LIFETOKEN_TRACKING_KEY || '',
      serverUrl: process.env.LIFETOKEN_SERVER_URL || 'https://api.lifetoken.com',
      projectTag: 'gemini-example',
      customTags: ['demo', 'gemini'],
    },
    'gemini-pro' // Default model
  );

  console.log('Sending request to Gemini...');

  try {
    // Get the generative model
    const model = client.getGenerativeModel();

    // Generate content
    // This will be automatically tracked by LifeToken
    const result = await model.generateContent('What is the meaning of life?');

    const response = result.response;
    console.log('Response:', response.text());
    console.log('\nUsage:');
    console.log('- Prompt tokens:', response.usageMetadata?.promptTokenCount);
    console.log('- Completion tokens:', response.usageMetadata?.candidatesTokenCount);
    console.log('- Total tokens:', response.usageMetadata?.totalTokenCount);
    console.log('\n✅ Request automatically tracked in LifeToken!');
  } catch (error) {
    console.error('Error:', error);
  }
}

main();
