import { API_BASE_URL, getAuthToken } from "./authApi";
import {
  isValidEmail,
  isValidIndianMobileNumber,
  isValidIsoDate,
} from "../utils/validation";

export type Pagination = {
  page: number;
  limit: number;
  totalItems: number;
  totalPages: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

export type Property = {
  id: string;
  name: string;
  code?: string;
  reraId?: string;
  city?: string;
  location?: string;
  description?: string;
  amenities: string[];
  rate?: number;
  commissionPercent?: number;
  images: string[];
};

export type PlotBookingClient = {
  id?: string;
  customerName?: string;
  phoneNumber?: string;
  email?: string;
};

export type PlotBooking = {
  client?: PlotBookingClient;
  buyerFullName?: string;
  buyerPhone?: string;
  buyerEmail?: string;
  billingAddress?: string;
  discount?: number;
  advancePaid?: number;
  nextDueDate?: string;
  paymentMode?: string;
  receiptReference?: string;
  bookedAt?: string;
};

export type Plot = {
  id: string;
  plotNumber: string;
  area?: number;
  rate?: number;
  commissionPercent?: number;
  dimension?: string;
  roadWidth?: number;
  facing?: string;
  price?: number;
  isCornerPlot?: boolean;
  bookingStatus: string;
  lockedAt?: string;
  lockExpiresAt?: string;
  booking?: PlotBooking;
  serverTimeOffsetMs?: number;
  images: string[];
};

export type PlotSummary = {
  total: number;
  available: number;
  locked?: number;
  booked: number;
  sold: number;
};

export type PropertyPage = {
  properties: Property[];
  pagination: Pagination;
};

export type PlotPage = {
  plots: Plot[];
  pagination: Pagination;
  plotSummary: PlotSummary;
};

export type PlotBookingInput = {
  client?: string;
  buyerFullName?: string;
  buyerPhone?: string;
  buyerEmail?: string;
  billingAddress?: string;
  discount?: number;
  advancePaid?: number;
  nextDueDate?: string;
  paymentMode: "cash" | "bank_transfer" | "cheque" | "upi" | "other";
  receiptReference?: string;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

export class InventoryApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly payload: unknown,
  ) {
    super(message);
    this.name = "InventoryApiError";
  }
}

function stringArray(...values: unknown[]): string[] {
  const found: string[] = [];
  for (const value of values) {
    if (typeof value === "string" && value.trim()) found.push(value);
    if (isRecord(value) && typeof value.url === "string" && value.url.trim()) {
      found.push(value.url);
    }
    if (Array.isArray(value)) {
      for (const image of value) {
        if (typeof image === "string" && image.trim()) {
          found.push(image);
        } else if (isRecord(image) && typeof image.url === "string") {
          found.push(image.url);
        }
      }
    }
  }
  return [...new Set(found)];
}

function parsePagination(value: unknown): Pagination {
  if (!isRecord(value)) {
    throw new Error("The inventory API did not return pagination details.");
  }
  const page = optionalNumber(value.page);
  const limit = optionalNumber(value.limit);
  const totalItems = optionalNumber(value.totalItems);
  const totalPages = optionalNumber(value.totalPages);
  if (
    page === undefined ||
    limit === undefined ||
    totalItems === undefined ||
    totalPages === undefined ||
    typeof value.hasNextPage !== "boolean" ||
    typeof value.hasPreviousPage !== "boolean"
  ) {
    throw new Error("The inventory API returned invalid pagination details.");
  }
  return {
    page,
    limit,
    totalItems,
    totalPages,
    hasNextPage: value.hasNextPage,
    hasPreviousPage: value.hasPreviousPage,
  };
}

function parseProperty(value: unknown): Property {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.name !== "string"
  ) {
    throw new Error("The properties API returned an invalid property.");
  }
  return {
    id: value._id,
    name: value.name,
    code: optionalString(value.code),
    reraId: optionalString(value.rera_id),
    city: optionalString(value.city),
    location: optionalString(value.location),
    description: optionalString(value.description),
    amenities: Array.isArray(value.amenities)
      ? value.amenities.filter((item): item is string => typeof item === "string")
      : [],
    rate: optionalNumber(value.rate),
    commissionPercent: optionalNumber(value.comm_percent),
    images: stringArray(value.images, value.image, value.image_urls, value.image_url),
  };
}

function parsePlotBooking(value: unknown): PlotBooking | undefined {
  if (!isRecord(value)) return undefined;
  const client = isRecord(value.client)
    ? {
        id: optionalString(value.client._id),
        customerName: optionalString(value.client.customer_name),
        phoneNumber: optionalString(value.client.phone_number),
        email: optionalString(value.client.email),
      }
    : undefined;
  return {
    client,
    buyerFullName: optionalString(value.buyer_full_name),
    buyerPhone: optionalString(value.buyer_phone),
    buyerEmail: optionalString(value.buyer_email),
    billingAddress: optionalString(value.billing_address),
    discount: optionalNumber(value.discount),
    advancePaid: optionalNumber(value.advance_paid),
    nextDueDate: optionalString(value.next_due_date),
    paymentMode: optionalString(value.payment_mode),
    receiptReference: optionalString(value.receipt_reference),
    bookedAt: optionalString(value.booked_at),
  };
}

function parsePlot(value: unknown, serverTimeOffsetMs?: number): Plot {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.plot_number !== "string" ||
    typeof value.booking_status !== "string"
  ) {
    throw new Error("The plots API returned an invalid plot.");
  }
  return {
    id: value._id,
    plotNumber: value.plot_number,
    area: optionalNumber(value.area),
    rate: optionalNumber(value.rate),
    commissionPercent: optionalNumber(value.comm_percent),
    dimension: optionalString(value.dimension),
    roadWidth: optionalNumber(value.road_width),
    facing: optionalString(value.facing),
    price: optionalNumber(value.price),
    isCornerPlot: typeof value.is_corner_plot === "boolean" ? value.is_corner_plot : undefined,
    bookingStatus: value.booking_status.trim().toLowerCase(),
    lockedAt: optionalString(value.locked_at),
    lockExpiresAt: optionalString(value.lock_expires_at),
    booking: parsePlotBooking(value.booking),
    serverTimeOffsetMs,
    images: stringArray(value.images, value.image, value.image_urls, value.image_url),
  };
}

function parsePlotSummary(value: unknown): PlotSummary {
  if (!isRecord(value)) {
    throw new Error("The plots API did not return plot availability totals.");
  }
  const total = optionalNumber(value.total);
  const available = optionalNumber(value.available);
  const booked = optionalNumber(value.booked);
  const sold = optionalNumber(value.sold);
  const locked = optionalNumber(value.locked);
  if (
    total === undefined ||
    available === undefined ||
    booked === undefined ||
    sold === undefined
  ) {
    throw new Error("The plots API returned invalid plot availability totals.");
  }
  return { total, available, locked, booked, sold };
}

async function request<T>({
  path,
  query,
  method = "GET",
  body,
  signal,
}: {
  path: string;
  query?: Record<string, string>;
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: Record<string, unknown>;
  signal?: AbortSignal;
}): Promise<{ data: T; serverTimeOffsetMs?: number }> {
  const url = new URL(`${API_BASE_URL}/api/${path}`);
  for (const [key, value] of Object.entries(query ?? {})) {
    if (value) url.searchParams.set(key, value);
  }

  const token = await getAuthToken();
  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method,
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(body ? { "Content-Type": "application/json" } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(
        `Could not reach the Nimra API at ${API_BASE_URL}. Check the API URL and network connection.`,
      );
    }
    throw error;
  }

  let data: unknown = null;
  try {
    const responseText = await response.text();
    if (responseText.trim()) data = JSON.parse(responseText);
  } catch {
    if (response.ok) {
      throw new Error("The inventory API returned an unreadable response.");
    }
  }
  if (!response.ok) {
    const apiError = isRecord(data) ? data : {};
    throw new InventoryApiError(
      (typeof apiError.message === "string" && apiError.message) ||
        (typeof apiError.error === "string" && apiError.error) ||
        `The inventory request failed with status ${response.status}.`,
      response.status,
      data,
    );
  }
  const dateHeader = response.headers.get("Date");
  const serverDate = dateHeader ? Date.parse(dateHeader) : Number.NaN;
  const serverTimeOffsetMs = Number.isFinite(serverDate) ? serverDate - Date.now() : undefined;
  return { data: data as T, serverTimeOffsetMs };
}

function parsePlotResponse(data: unknown, serverTimeOffsetMs?: number): Plot {
  const value = isRecord(data) && isRecord(data.plot) ? data.plot : data;
  return parsePlot(value, serverTimeOffsetMs);
}

export async function fetchProperties(input: {
  page: number;
  limit: number;
  search: string;
  signal?: AbortSignal;
}): Promise<PropertyPage> {
  const { data } = await request<Record<string, unknown>>({
    path: "properties",
    query: {
      page: String(input.page),
      limit: String(input.limit),
      search: input.search,
    },
    signal: input.signal,
  });
  if (!Array.isArray(data.properties)) {
    throw new Error("The properties API response did not include a property list.");
  }
  return {
    properties: data.properties.map(parseProperty),
    pagination: parsePagination(data.pagination),
  };
}

export async function fetchPlots(input: {
  propertyId: string;
  page: number;
  limit: number;
  search: string;
  bookingStatus?: string;
  signal?: AbortSignal;
}): Promise<PlotPage> {
  const { data, serverTimeOffsetMs } = await request<Record<string, unknown>>({
    path: "plots",
    query: {
      property: input.propertyId,
      page: String(input.page),
      limit: String(input.limit),
      search: input.search,
      booking_status: input.bookingStatus ?? "",
    },
    signal: input.signal,
  });
  if (!Array.isArray(data.plots)) {
    throw new Error("The plots API response did not include a plot list.");
  }
  return {
    plots: data.plots.map((plot) => parsePlot(plot, serverTimeOffsetMs)),
    pagination: parsePagination(data.pagination),
    plotSummary: parsePlotSummary(data.plotSummary),
  };
}

export async function fetchPlot(plotId: string): Promise<Plot> {
  const { data, serverTimeOffsetMs } = await request<unknown>({
    path: `plots/${encodeURIComponent(plotId)}`,
  });
  return parsePlotResponse(data, serverTimeOffsetMs);
}

export async function lockPlot(plotId: string): Promise<Plot> {
  const { data, serverTimeOffsetMs } = await request<unknown>({
    path: `plots/${encodeURIComponent(plotId)}/lock`,
    method: "POST",
  });
  return parsePlotResponse(data, serverTimeOffsetMs);
}

export async function releasePlotLock(plotId: string): Promise<Plot> {
  const { data, serverTimeOffsetMs } = await request<unknown>({
    path: `plots/${encodeURIComponent(plotId)}/lock`,
    method: "DELETE",
  });
  if (isRecord(data) && (typeof data._id === "string" || isRecord(data.plot))) {
    return parsePlotResponse(data, serverTimeOffsetMs);
  }
  return fetchPlot(plotId);
}

export async function bookPlot(plotId: string, input: PlotBookingInput): Promise<Plot> {
  if (input.buyerPhone && !isValidIndianMobileNumber(input.buyerPhone.trim())) {
    throw new Error("Enter a valid 10-digit Indian buyer mobile number.");
  }
  if (input.buyerEmail?.trim() && !isValidEmail(input.buyerEmail)) {
    throw new Error("Enter a valid buyer email address.");
  }
  if (input.nextDueDate?.trim() && !isValidIsoDate(input.nextDueDate.trim())) {
    throw new Error("Enter the next due date as a valid YYYY-MM-DD date.");
  }
  const body: Record<string, unknown> = {
    payment_mode: input.paymentMode,
    discount: input.discount ?? 0,
    advance_paid: input.advancePaid ?? 0,
  };
  if (input.client) body.client = input.client;
  if (input.buyerFullName?.trim()) body.buyer_full_name = input.buyerFullName.trim();
  if (input.buyerPhone?.trim()) body.buyer_phone = input.buyerPhone.trim();
  if (input.buyerEmail?.trim()) body.buyer_email = input.buyerEmail.trim();
  if (input.billingAddress?.trim()) body.billing_address = input.billingAddress.trim();
  if (input.nextDueDate?.trim()) body.next_due_date = input.nextDueDate.trim();
  if (input.receiptReference?.trim()) body.receipt_reference = input.receiptReference.trim();
  const { data, serverTimeOffsetMs } = await request<unknown>({
    path: `plots/${encodeURIComponent(plotId)}/book`,
    method: "POST",
    body,
  });
  if (isRecord(data) && (typeof data._id === "string" || isRecord(data.plot))) {
    return parsePlotResponse(data, serverTimeOffsetMs);
  }
  return fetchPlot(plotId);
}
