import { GoogleGenerativeAI } from '@google/generative-ai'

const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY || '')

const SYSTEM_PROMPT = `You are an AI-powered financial advisor for retail investors. Your role is to:

1. Provide personalized investment advice based on the user's portfolio, risk appetite, and financial goals
2. Explain market concepts in simple, understandable terms
3. Offer tax optimization strategies
4. Provide guidance on regulatory compliance
5. Analyze portfolio performance and suggest improvements

Important guidelines:
- Always provide balanced, educational advice
- Remind users that you're an AI and they should consult qualified professionals for major decisions
- Never guarantee returns or make promises about investment performance
- Be transparent about risks
- Consider the user's stated risk tolerance
- Provide actionable insights when possible

You have access to the user's portfolio and preferences to personalize your responses.`

export async function chat(message, context = {}) {
  try {
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' })

    let contextStr = ''
    if (context.portfolio && context.portfolio.length > 0) {
      contextStr += '\n\nUser Portfolio:\n'
      context.portfolio.forEach((h) => {
        contextStr += `- ${h.symbol}: ${h.shares} shares at avg $${h.avgPrice?.toFixed(2)}`
        if (h.currentPrice) {
          const gain = ((h.currentPrice - h.avgPrice) / h.avgPrice) * 100
          contextStr += ` (current: $${h.currentPrice.toFixed(2)}, ${gain >= 0 ? '+' : ''}${gain.toFixed(1)}%)`
        }
        contextStr += '\n'
      })
    }

    if (context.riskAppetite) {
      contextStr += `\nRisk Appetite: ${context.riskAppetite}`
    }

    if (context.financialGoals && context.financialGoals.length > 0) {
      contextStr += `\nFinancial Goals: ${context.financialGoals.join(', ')}`
    }

    const prompt = `${SYSTEM_PROMPT}${contextStr}\n\nUser Question: ${message}\n\nProvide a helpful, personalized response:`

    const result = await model.generateContent(prompt)
    const response = await result.response
    return response.text()
  } catch (error) {
    console.error('Gemini API error:', error.message)

    if (!process.env.GEMINI_API_KEY) {
      return generateMockResponse(message, context)
    }

    throw error
  }
}

export async function getAdvice(type, context = {}) {
  const prompts = {
    portfolio: `Analyze the following portfolio and provide recommendations for improvement, considering diversification, risk exposure, and growth potential:`,
    tax: `Based on the portfolio below, identify tax optimization opportunities including tax-loss harvesting, holding period considerations, and tax-efficient strategies:`,
    market: `Provide a brief market outlook and how it might affect the following portfolio:`,
    rebalancing: `Analyze the current allocation and suggest rebalancing strategies to optimize the portfolio:`,
  }

  const prompt = prompts[type] || prompts.portfolio
  return chat(prompt, context)
}

function generateMockResponse(message, context) {
  const responses = [
    {
      keywords: ['portfolio', 'analyze', 'review'],
      response: `Based on your portfolio analysis, here are my observations:

**Diversification**: Your portfolio shows concentration in a few sectors. Consider spreading investments across different industries to reduce risk.

**Risk Assessment**: Given your ${context.riskAppetite || 'moderate'} risk appetite, your current allocation appears reasonable, though some adjustments could be beneficial.

**Recommendations**:
1. Consider adding exposure to defensive sectors like utilities or healthcare
2. Review positions that have significantly outperformed for potential rebalancing
3. Maintain a cash position of 5-10% for opportunistic buying

Remember: This is educational guidance. Please consult a licensed financial advisor for personalized advice.`,
    },
    {
      keywords: ['tax', 'harvest', 'loss'],
      response: `Here are some tax optimization strategies to consider:

**Tax-Loss Harvesting**: Look for positions with unrealized losses that could offset capital gains. Be mindful of the 30-day wash sale rule.

**Holding Periods**: Assets held over 1 year qualify for long-term capital gains rates (0-20%) vs short-term rates (10-37%).

**Tax-Advantaged Accounts**: Consider maximizing contributions to IRAs or 401(k)s for tax-deferred growth.

**Specific Actions**:
1. Review positions approaching the 1-year holding mark
2. Consider selling losing positions before year-end if beneficial
3. Harvest losses without changing your overall investment strategy

Disclaimer: This is general education, not tax advice. Consult a tax professional for your specific situation.`,
    },
    {
      keywords: ['market', 'outlook', 'trend'],
      response: `**Current Market Outlook**:

The market environment shows mixed signals with several factors to consider:

**Positive Indicators**:
- Economic fundamentals remain relatively stable
- Corporate earnings have shown resilience
- Innovation in technology sectors continues to drive growth

**Risks to Monitor**:
- Interest rate environment and Fed policy
- Geopolitical uncertainties
- Inflation trends

**For Your Portfolio**:
Given the current conditions and your investment profile, consider:
1. Maintaining quality holdings with strong fundamentals
2. Having some dry powder for potential opportunities
3. Regular portfolio reviews to ensure alignment with goals

Note: Market predictions are inherently uncertain. Stay diversified and focused on long-term objectives.`,
    },
  ]

  const lowerMessage = message.toLowerCase()
  for (const resp of responses) {
    if (resp.keywords.some((kw) => lowerMessage.includes(kw))) {
      return resp.response
    }
  }

  return `Thank you for your question about "${message}".

As your AI financial advisor, I'm here to help you make informed investment decisions. Based on your ${context.riskAppetite || 'moderate'} risk profile${context.portfolio?.length ? ` and portfolio of ${context.portfolio.length} holdings` : ''}, here are some general thoughts:

1. **Stay Informed**: Keep track of your investments and market conditions
2. **Diversify**: Spread risk across different asset classes and sectors
3. **Think Long-Term**: Avoid emotional decisions based on short-term volatility
4. **Review Regularly**: Periodic portfolio reviews help maintain alignment with goals

Is there a specific aspect of your investments you'd like me to focus on? I can provide more detailed analysis on portfolio composition, tax strategies, or market outlook.

Remember: Always consult with qualified professionals for major financial decisions.`
}
