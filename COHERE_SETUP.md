# 🚀 Get Your FREE Cohere API Key

Your testing agent now uses **Cohere AI** - it's **FREE** and perfect for your use case!

## Step 1: Create a Cohere Account

1. Go to: **https://dashboard.cohere.com/welcome/register**
2. Sign up with your email (or Google/GitHub)
3. Verify your email

## Step 2: Get Your API Key

1. After logging in, go to: **https://dashboard.cohere.com/api-keys**
2. Click "**Create API Key**" or use the default key shown
3. Copy the API key (starts with something like `abc123...`)

## Step 3: Add to Your Project

1. Open `server/.env` file
2. Replace this line:
   ```
   COHERE_API_KEY=your_cohere_api_key_here
   ```
   With:
   ```
   COHERE_API_KEY=your_actual_key_here
   ```

## Step 4: Restart Server

```bash
npm run dev
```

## ✅ What You Get

With Cohere API key configured:
- ✨ **Dynamic Gherkin generation** based on your test instructions
- 🤖 **Smart automation scripts** tailored to your website
- 🎯 **Context-aware testing** that understands your needs
- 🔍 **Intelligent UI element detection**

## 💰 Pricing

- **FREE tier**: 1000 API calls/month
- **More than enough** for testing automation
- No credit card required for free tier

## 🆘 Troubleshooting

If you see "Using demo mode" in the console:
1. Check that your API key is correctly pasted in `.env`
2. Make sure there are no extra spaces
3. Restart the server with `npm run dev`

## 📖 Demo Mode

Without an API key, the system uses hardcoded demo scripts - **it still works**, but won't be customized to your specific needs.

---

**Questions?** Just ask! 🙂
