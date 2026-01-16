import { useQuery } from '@tanstack/react-query'
import { marketService } from '../services/api'

export function useStockQuote(symbol) {
  return useQuery({
    queryKey: ['quote', symbol],
    queryFn: () => marketService.getQuote(symbol).then(res => res.data),
    enabled: !!symbol,
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60,
  })
}

export function useStockHistory(symbol, interval = 'daily') {
  return useQuery({
    queryKey: ['history', symbol, interval],
    queryFn: () => marketService.getHistory(symbol, interval).then(res => res.data),
    enabled: !!symbol,
    staleTime: 1000 * 60 * 5,
  })
}

export function useStockSearch(query) {
  return useQuery({
    queryKey: ['search', query],
    queryFn: () => marketService.searchStocks(query).then(res => res.data),
    enabled: query.length >= 2,
    staleTime: 1000 * 60 * 10,
  })
}

export function useMultipleQuotes(symbols) {
  return useQuery({
    queryKey: ['quotes', symbols],
    queryFn: () => marketService.getMultipleQuotes(symbols).then(res => res.data),
    enabled: symbols.length > 0,
    staleTime: 1000 * 60,
    refetchInterval: 1000 * 60,
  })
}
