const orderDataPages = new Set(['/', '/orders', '/customers', '/products', '/reports'])

export function shouldRefreshForOrder(pathname: string) {
  return orderDataPages.has(pathname) || /^\/(?:orders|customers)\/(?!new$)[^/]+$/.test(pathname)
}
