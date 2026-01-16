const TAX_RATES = {
  shortTerm: {
    brackets: [
      { min: 0, max: 11600, rate: 0.10 },
      { min: 11600, max: 47150, rate: 0.12 },
      { min: 47150, max: 100525, rate: 0.22 },
      { min: 100525, max: 191950, rate: 0.24 },
      { min: 191950, max: 243725, rate: 0.32 },
      { min: 243725, max: 609350, rate: 0.35 },
      { min: 609350, max: Infinity, rate: 0.37 },
    ],
  },
  longTerm: {
    brackets: [
      { min: 0, max: 47025, rate: 0.00 },
      { min: 47025, max: 518900, rate: 0.15 },
      { min: 518900, max: Infinity, rate: 0.20 },
    ],
  },
}

export function calculateCapitalGains(holdings, quotes) {
  const results = {
    shortTermGains: 0,
    shortTermLosses: 0,
    longTermGains: 0,
    longTermLosses: 0,
    totalUnrealizedGain: 0,
    holdings: [],
  }

  const oneYearAgo = new Date()
  oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)

  holdings.forEach((holding) => {
    const quote = quotes[holding.symbol]
    if (!quote) return

    const currentPrice = quote.price
    const costBasis = holding.quantity * holding.avgPrice
    const currentValue = holding.quantity * currentPrice
    const gain = currentValue - costBasis
    const purchaseDate = new Date(holding.purchaseDate)
    const isLongTerm = purchaseDate < oneYearAgo
    const holdingDays = Math.floor((Date.now() - purchaseDate.getTime()) / (1000 * 60 * 60 * 24))

    const holdingResult = {
      symbol: holding.symbol,
      quantity: holding.quantity,
      costBasis,
      currentValue,
      gain,
      gainPercent: (gain / costBasis) * 100,
      isLongTerm,
      holdingDays,
      purchaseDate: holding.purchaseDate,
    }

    results.holdings.push(holdingResult)
    results.totalUnrealizedGain += gain

    if (gain >= 0) {
      if (isLongTerm) {
        results.longTermGains += gain
      } else {
        results.shortTermGains += gain
      }
    } else {
      if (isLongTerm) {
        results.longTermLosses += Math.abs(gain)
      } else {
        results.shortTermLosses += Math.abs(gain)
      }
    }
  })

  return results
}

export function estimateTaxLiability(capitalGains, annualIncome = 75000) {
  const { shortTermGains, shortTermLosses, longTermGains, longTermLosses } = capitalGains

  // Net gains
  const netShortTerm = shortTermGains - shortTermLosses
  const netLongTerm = longTermGains - longTermLosses

  // Short-term gains taxed as ordinary income
  let shortTermTax = 0
  if (netShortTerm > 0) {
    const effectiveIncome = annualIncome + netShortTerm
    for (const bracket of TAX_RATES.shortTerm.brackets) {
      if (effectiveIncome > bracket.min) {
        const taxableInBracket = Math.min(effectiveIncome, bracket.max) - bracket.min
        shortTermTax += taxableInBracket * bracket.rate
      }
    }
    // Subtract tax on base income
    let baseTax = 0
    for (const bracket of TAX_RATES.shortTerm.brackets) {
      if (annualIncome > bracket.min) {
        const taxableInBracket = Math.min(annualIncome, bracket.max) - bracket.min
        baseTax += taxableInBracket * bracket.rate
      }
    }
    shortTermTax = shortTermTax - baseTax
  }

  // Long-term gains taxed at preferential rates
  let longTermTax = 0
  if (netLongTerm > 0) {
    for (const bracket of TAX_RATES.longTerm.brackets) {
      if (annualIncome + netLongTerm > bracket.min) {
        const start = Math.max(bracket.min, annualIncome)
        const end = Math.min(bracket.max, annualIncome + netLongTerm)
        if (end > start) {
          longTermTax += (end - start) * bracket.rate
        }
      }
    }
  }

  return {
    netShortTermGain: netShortTerm,
    netLongTermGain: netLongTerm,
    shortTermTax: Math.max(0, shortTermTax),
    longTermTax: Math.max(0, longTermTax),
    totalEstimatedTax: Math.max(0, shortTermTax) + Math.max(0, longTermTax),
    effectiveRate:
      (netShortTerm + netLongTerm) > 0
        ? ((Math.max(0, shortTermTax) + Math.max(0, longTermTax)) /
            (netShortTerm + netLongTerm)) *
          100
        : 0,
  }
}

export function identifyHarvestingOpportunities(holdings, quotes) {
  const opportunities = []

  holdings.forEach((holding) => {
    const quote = quotes[holding.symbol]
    if (!quote) return

    const gain = (quote.price - holding.avgPrice) * holding.quantity

    if (gain < 0) {
      const purchaseDate = new Date(holding.purchaseDate)
      const oneYearAgo = new Date()
      oneYearAgo.setFullYear(oneYearAgo.getFullYear() - 1)
      const isLongTerm = purchaseDate < oneYearAgo

      opportunities.push({
        symbol: holding.symbol,
        loss: Math.abs(gain),
        lossPercent: ((quote.price - holding.avgPrice) / holding.avgPrice) * 100,
        isLongTerm,
        currentPrice: quote.price,
        avgPrice: holding.avgPrice,
        quantity: holding.quantity,
      })
    }
  })

  return opportunities.sort((a, b) => b.loss - a.loss)
}

export function generateTaxSummary(holdings, quotes, annualIncome) {
  const capitalGains = calculateCapitalGains(holdings, quotes)
  const taxLiability = estimateTaxLiability(capitalGains, annualIncome)
  const harvestingOpportunities = identifyHarvestingOpportunities(holdings, quotes)

  return {
    capitalGains,
    taxLiability,
    harvestingOpportunities,
    recommendations: generateTaxRecommendations(capitalGains, harvestingOpportunities),
  }
}

function generateTaxRecommendations(capitalGains, opportunities) {
  const recommendations = []

  if (opportunities.length > 0) {
    const totalLosses = opportunities.reduce((sum, o) => sum + o.loss, 0)
    recommendations.push({
      type: 'harvest',
      title: 'Tax-Loss Harvesting Opportunity',
      description: `You have $${totalLosses.toFixed(2)} in unrealized losses across ${opportunities.length} positions that could offset gains.`,
      priority: 'high',
    })
  }

  if (capitalGains.shortTermGains > capitalGains.longTermGains) {
    recommendations.push({
      type: 'hold',
      title: 'Consider Holding Longer',
      description:
        'A significant portion of your gains are short-term. Holding for over a year would qualify for lower long-term rates.',
      priority: 'medium',
    })
  }

  const nearLongTerm = capitalGains.holdings.filter(
    (h) => h.holdingDays > 300 && h.holdingDays < 365 && h.gain > 0
  )
  if (nearLongTerm.length > 0) {
    recommendations.push({
      type: 'wait',
      title: 'Positions Approaching Long-Term Status',
      description: `${nearLongTerm.length} position(s) with gains will qualify for long-term rates within 65 days.`,
      priority: 'high',
    })
  }

  return recommendations
}
