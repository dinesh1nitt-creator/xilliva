// GST rate lookup by HSN code prefix (simplified)
const HSN_RATES: Record<string, number> = {
  '01': 0, '02': 0, '03': 0, '04': 5, '05': 0,
  '06': 0, '07': 0, '08': 0, '09': 5, '10': 0,
  '11': 5, '12': 5, '13': 5, '14': 0, '15': 5,
  '16': 12, '17': 28, '18': 18, '19': 18, '20': 12,
  '21': 12, '22': 18, '23': 0, '24': 28, '25': 18,
  '26': 18, '27': 18, '28': 18, '29': 18, '30': 12,
  '31': 5, '32': 18, '33': 18, '34': 18, '35': 18,
  '36': 18, '37': 18, '38': 18, '39': 18, '40': 18,
  '41': 5, '42': 12, '43': 12, '44': 12, '45': 12,
  '46': 12, '47': 12, '48': 12, '49': 12, '50': 5,
  '51': 5, '52': 5, '53': 5, '54': 5, '55': 5,
  '56': 12, '57': 12, '58': 12, '59': 12, '60': 12,
  '61': 5, '62': 12, '63': 5, '64': 18, '65': 12,
  '66': 18, '67': 18, '68': 28, '69': 18, '70': 18,
  '71': 3, '72': 18, '73': 18, '74': 18, '75': 18,
  '76': 18, '77': 18, '78': 18, '79': 18, '80': 18,
  '81': 18, '82': 18, '83': 18, '84': 18, '85': 18,
  '86': 18, '87': 28, '88': 18, '89': 5, '90': 12,
  '91': 18, '92': 28, '93': 12, '94': 18, '95': 28,
  '96': 18, '97': 28, '98': 28, '99': 18
}

// GST rate for SAC (services)
const SAC_RATES: Record<string, number> = {
  '9954': 18, '9961': 18, '9962': 18, '9963': 5,
  '9964': 5, '9965': 18, '9966': 18, '9967': 18,
  '9968': 18, '9969': 18, '9971': 18, '9972': 18,
  '9973': 18, '9981': 18, '9982': 18, '9983': 18,
  '9984': 18, '9985': 18, '9986': 12, '9987': 18,
  '9988': 5, '9989': 18, '9991': 0, '9992': 0,
  '9993': 0, '9994': 18, '9995': 18, '9996': 28,
  '9997': 18, '9998': 0, '9999': 18
}

export interface TaxResult {
  taxRate: number
  cgst: number
  sgst: number
  igst: number
  isInterState: boolean
}

export function getTaxByHSN(hsnCode: string): number {
  const prefix = hsnCode.substring(0, 2)
  return HSN_RATES[prefix] ?? 18
}

export function getTaxBySAC(sacCode: string): number {
  return SAC_RATES[sacCode] ?? 18
}

export function calculateTax(
  amount: number,
  taxRate: number,
  sellerState: string | null | undefined,
  buyerState: string | null | undefined
): TaxResult {
  const isInterState = !sellerState || !buyerState || sellerState !== buyerState
  const taxAmount = (amount * taxRate) / 100

  if (isInterState) {
    return { taxRate, cgst: 0, sgst: 0, igst: taxAmount, isInterState: true }
  }
  const half = taxAmount / 2
  return { taxRate, cgst: half, sgst: half, igst: 0, isInterState: false }
}
