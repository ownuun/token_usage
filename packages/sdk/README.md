# @lifetoken/sdk

> Automatic AI request tracking for OpenAI, Anthropic (Claude), and Google Gemini

LifeToken SDK provides wrapped clients for popular AI services that automatically track all your API requests, including prompts, responses, token usage, and costs.

## Features

- 🔄 **Automatic Tracking**: All requests are automatically sent to LifeToken server
- 🚀 **Non-Blocking**: Tracking happens asynchronously without affecting response times
- 🛡️ **Error Resilient**: Tracking failures never break your application
- 🏷️ **Tagging Support**: Add project tags and custom tags for organization
- 💰 **Cost Estimation**: Automatic cost calculation based on current pricing
- 📦 **TypeScript**: Full TypeScript support with complete type definitions

## Installation

```bash
npm install @lifetoken/sdk

# Also install the AI SDK you want to use:
npm install openai              # For OpenAI
npm install @anthropic-ai/sdk   # For Anthropic (Claude)
npm install @google/generative-ai  # For Google Gemini
```

## Quick Start

### OpenAI

```typescript
import { LifeTokenOpenAI } from '@lifetoken/sdk';

const client = new LifeTokenOpenAI({
  apiKey: 'sk-...', // Your OpenAI API key
  trackingKey: 'lt-...', // Your LifeToken tracking key
  projectTag: 'my-project',
});

const response = await client.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Hello!' }],
});
```

### Anthropic (Claude)

```typescript
import { LifeTokenAnthropic } from '@lifetoken/sdk';

const client = new LifeTokenAnthropic({
  apiKey: 'sk-ant-...', // Your Anthropic API key
  trackingKey: 'lt-...', // Your LifeToken tracking key
  projectTag: 'my-project',
});

const response = await client.messages.create({
  model: 'claude-3-5-sonnet-20241022',
  max_tokens: 1024,
  messages: [{ role: 'user', content: 'Hello!' }],
});
```

### Google Gemini

```typescript
import { LifeTokenGemini } from '@lifetoken/sdk';

const client = new LifeTokenGemini(
  {
    apiKey: 'AIza...', // Your Gemini API key
    trackingKey: 'lt-...', // Your LifeToken tracking key
    projectTag: 'my-project',
  },
  'gemini-pro' // Model name
);

const model = client.getGenerativeModel();
const result = await model.generateContent('Hello!');
```

## Configuration

### LifeTokenConfig

```typescript
interface LifeTokenConfig {
  // Required: Your AI service API key
  apiKey: string;

  // Required: Your LifeToken tracking key
  trackingKey: string;

  // Optional: LifeToken server URL (default: https://api.lifetoken.com)
  serverUrl?: string;

  // Optional: Default project tag for all requests
  projectTag?: string;

  // Optional: Default custom tags for all requests
  customTags?: string[];
}
```

## Advanced Usage

### Per-Request Tags

You can override default tags for specific requests:

```typescript
const client = new LifeTokenOpenAI({
  apiKey: 'sk-...',
  trackingKey: 'lt-...',
  projectTag: 'default-project',
  customTags: ['production'],
});

// Override tags for this specific request
const response = await client.chat.completions.create({
  model: 'gpt-4',
  messages: [{ role: 'user', content: 'Hello!' }],
  _tracking: {
    projectTag: 'special-project',
    customTags: ['experiment', 'testing'],
  },
});
```

### Custom Server URL

For self-hosted LifeToken instances:

```typescript
const client = new LifeTokenOpenAI({
  apiKey: 'sk-...',
  trackingKey: 'lt-...',
  serverUrl: 'https://your-lifetoken-server.com',
});
```

## How It Works

1. You make a request using the LifeToken-wrapped client
2. The request is sent to the original AI service (OpenAI, Anthropic, or Gemini)
3. After receiving the response, tracking data is sent asynchronously to LifeToken
4. Your application receives the response immediately without waiting for tracking

The SDK uses a "fire-and-forget" pattern for tracking to ensure zero impact on your application's response time. If tracking fails, it only logs a warning without throwing errors.

## Cost Estimation

The SDK automatically estimates costs based on token usage and current pricing:

- **OpenAI**: GPT-4, GPT-4 Turbo, GPT-4o, GPT-3.5 Turbo
- **Anthropic**: Claude 3 Opus, Sonnet, Haiku, and Claude 3.5 variants
- **Gemini**: Gemini Pro, Gemini 1.5 Pro/Flash, Gemini Ultra

Cost estimates are calculated at the time of the request and may not reflect the latest pricing. Check the [pricing pages](https://openai.com/pricing) for current rates.

## Environment Variables

For the examples to work, set these environment variables:

```bash
# For OpenAI
export OPENAI_API_KEY=sk-...

# For Anthropic
export ANTHROPIC_API_KEY=sk-ant-...

# For Gemini
export GEMINI_API_KEY=AIza...

# LifeToken tracking key (get from LifeToken dashboard)
export LIFETOKEN_TRACKING_KEY=lt-...

# Optional: Custom LifeToken server
export LIFETOKEN_SERVER_URL=https://api.lifetoken.com
```

## Examples

See the `examples/` directory for complete working examples:

- `openai-example.ts` - OpenAI chat completions
- `anthropic-example.ts` - Anthropic message creation
- `gemini-example.ts` - Google Gemini content generation

## API Reference

### LifeTokenOpenAI

Extends the official `OpenAI` client with automatic tracking.

```typescript
class LifeTokenOpenAI extends OpenAI {
  constructor(config: LifeTokenConfig);
}
```

### LifeTokenAnthropic

Extends the official `Anthropic` client with automatic tracking.

```typescript
class LifeTokenAnthropic extends Anthropic {
  constructor(config: LifeTokenConfig);
}
```

### LifeTokenGemini

Wraps the Google Generative AI client with automatic tracking.

```typescript
class LifeTokenGemini {
  constructor(config: LifeTokenConfig, modelName?: string);
  getGenerativeModel(config?: { model?: string }): GenerativeModel;
}
```

## License

MIT

## Support

For issues and questions:
- GitHub Issues: https://github.com/lifetoken/sdk/issues
- Documentation: https://docs.lifetoken.com
- Email: support@lifetoken.com
