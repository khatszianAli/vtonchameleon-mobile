import { apiHeaders, getApiBase, ensureOk } from "@/lib/api/http"

export interface DeliveryAddress {
  id: number
  label: string
  address: string
  is_default: boolean
  created_at: string
}

export async function fetchDeliveryAddresses(): Promise<DeliveryAddress[]> {
  const res = await fetch(`${getApiBase()}/api/users/me/addresses`, {
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function createDeliveryAddress(payload: {
  label?: string
  address: string
  is_default?: boolean
}): Promise<DeliveryAddress> {
  const res = await fetch(`${getApiBase()}/api/users/me/addresses`, {
    method: "POST",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function updateDeliveryAddress(
  id: number,
  payload: {
    label?: string
    address?: string
    is_default?: boolean
  },
): Promise<DeliveryAddress> {
  const res = await fetch(`${getApiBase()}/api/users/me/addresses/${id}`, {
    method: "PUT",
    headers: apiHeaders(true),
    body: JSON.stringify(payload),
  })
  if (!res.ok) await ensureOk(res)
  return res.json()
}

export async function deleteDeliveryAddress(id: number): Promise<void> {
  const res = await fetch(`${getApiBase()}/api/users/me/addresses/${id}`, {
    method: "DELETE",
    headers: apiHeaders(),
  })
  if (!res.ok) await ensureOk(res)
}
