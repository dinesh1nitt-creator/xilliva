export function success(data: any, message = 'success') {
  return { code: 0, message, data }
}

export function list(
  data: any[],
  total: number,
  page: number,
  perPage: number
) {
  return {
    code: 0,
    message: 'success',
    data,
    page_context: {
      page,
      per_page: perPage,
      has_more_page: page * perPage < total,
      total
    }
  }
}

export function error(code: number, message: string, errors?: any[]) {
  const body: any = { code, message }
  if (errors) body.errors = errors
  return body
}
