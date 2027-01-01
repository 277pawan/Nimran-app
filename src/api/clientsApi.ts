import { API_BASE_URL, getAuthToken } from "./authApi";
import type { Pagination } from "./inventoryApi";
import { InventoryApiError } from "./inventoryApi";
import {
  isValidEmail,
  isValidIndianMobileNumber,
} from "../utils/validation";

export type ClientSource = "walkin" | "website" | "referral" | "broker" | "campaign";
export type ClientStatus =
  | "new"
  | "contacted"
  | "site_visit"
  | "negotiation"
  | "converted"
  | "registry"
  | "lost";

export type ClientProperty = {
  id: string;
  name: string;
  code?: string;
};

export type SalesClient = {
  id: string;
  customerName: string;
  phoneNumber: string;
  email?: string;
  source: ClientSource;
  interestedProperties: ClientProperty[];
  preferredPlotSize?: string;
  minBudget?: number;
  maxBudget?: number;
  initialEnquiryNotes?: string;
  status: ClientStatus;
  followUpRemarks: string;
  createdAt?: string;
};

export type ClientPage = {
  clients: SalesClient[];
  pagination: Pagination;
  count: number;
};

export type CreateClientInput = {
  customerName: string;
  phoneNumber: string;
  email?: string;
  source: ClientSource;
  interestedProperties: string[];
  preferredPlotSize?: string;
  minBudget?: number;
  maxBudget?: number;
  initialEnquiryNotes?: string;
};

export type ClientUpdate = Pick<SalesClient, "status" | "followUpRemarks">;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function optionalString(value: unknown): string | undefined {
  return typeof value === "string" && value.trim() ? value : undefined;
}

function optionalNumber(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) ? value : undefined;
}

function parsePagination(value: unknown): Pagination {
  if (!isRecord(value)) throw new Error("The clients API did not return pagination details.");
  const { page, limit, totalItems, totalPages, hasNextPage, hasPreviousPage } = value;
  if (
    typeof page !== "number" ||
    typeof limit !== "number" ||
    typeof totalItems !== "number" ||
    typeof totalPages !== "number" ||
    typeof hasNextPage !== "boolean" ||
    typeof hasPreviousPage !== "boolean"
  ) {
    throw new Error("The clients API returned invalid pagination details.");
  }
  return { page, limit, totalItems, totalPages, hasNextPage, hasPreviousPage };
}

function parseClient(value: unknown): SalesClient {
  if (
    !isRecord(value) ||
    typeof value._id !== "string" ||
    typeof value.customer_name !== "string" ||
    typeof value.phone_number !== "string" ||
    typeof value.lead_source !== "string" ||
    typeof value.lead_status !== "string"
  ) {
    throw new Error("The clients API returned an invalid client.");
  }
  const interestedProperties = Array.isArray(value.interested_properties)
    ? value.interested_properties.flatMap((property): ClientProperty[] => {
        if (typeof property === "string") {
          return [{ id: property, name: "Property" }];
        }
        if (isRecord(property) && typeof property._id === "string") {
          return [{
            id: property._id,
            name: typeof property.name === "string" ? property.name : "Property",
            code: optionalString(property.code),
          }];
        }
        return [];
      })
    : [];
  return {
    id: value._id,
    customerName: value.customer_name,
    phoneNumber: value.phone_number,
    email: optionalString(value.email),
    source: value.lead_source as ClientSource,
    interestedProperties,
    preferredPlotSize: optionalString(value.preferred_plot_size),
    minBudget: optionalNumber(value.min_budget),
    maxBudget: optionalNumber(value.max_budget),
    initialEnquiryNotes: optionalString(value.initial_enquiry_notes),
    status: value.lead_status as ClientStatus,
    followUpRemarks: typeof value.follow_up_remarks === "string" ? value.follow_up_remarks : "",
    createdAt: optionalString(value.createdAt) ?? optionalString(value.created_at),
  };
}

async function request(
  path: string,
  options: {
    method?: "GET" | "POST" | "PATCH";
    query?: Record<string, string>;
    body?: Record<string, unknown>;
    signal?: AbortSignal;
  } = {},
): Promise<unknown> {
  const url = new URL(`${API_BASE_URL}/api/${path}`);
  for (const [key, value] of Object.entries(options.query ?? {})) {
    if (value) url.searchParams.set(key, value);
  }

  const token = await getAuthToken();
  let response: Response;
  try {
    response = await fetch(url.toString(), {
      method: options.method ?? "GET",
      headers: {
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.body ? { "Content-Type": "application/json" } : {}),
      },
      body: options.body ? JSON.stringify(options.body) : undefined,
      signal: options.signal,
    });
  } catch (error) {
    if (error instanceof TypeError) {
      throw new Error(`Could not reach the Nimra API at ${API_BASE_URL}. Check the API URL and network connection.`);
    }
    throw error;
  }

  let data: unknown = null;
  try {
    const text = await response.text();
    if (text.trim()) data = JSON.parse(text);
  } catch {
    if (response.ok) throw new Error("The clients API returned an unreadable response.");
  }
  if (!response.ok) {
    const message = isRecord(data)
      ? (typeof data.message === "string" && data.message) ||
        (typeof data.error === "string" && data.error)
      : undefined;
    throw new InventoryApiError(
      message || `The clients request failed with status ${response.status}.`,
      response.status,
      data,
    );
  }
  return data;
}

export async function fetchClients(input: {
  page: number;
  limit: number;
  search: string;
  signal?: AbortSignal;
}): Promise<ClientPage> {
  const data = await request("clients", {
    query: {
      page: String(input.page),
      limit: String(input.limit),
      search: input.search,
    },
    signal: input.signal,
  });
  if (!isRecord(data) || !Array.isArray(data.clients)) {
    throw new Error("The clients API response did not include a client list.");
  }
  const pagination = parsePagination(data.pagination);
  return {
    clients: data.clients.map(parseClient),
    pagination,
    count: typeof data.count === "number" ? data.count : pagination.totalItems,
  };
}

export async function createClient(input: CreateClientInput): Promise<SalesClient> {
  const phoneNumber = input.phoneNumber.trim();
  const email = input.email?.trim();
  if (!isValidIndianMobileNumber(phoneNumber)) {
    throw new Error("Enter a valid 10-digit Indian mobile number.");
  }
  if (email && !isValidEmail(email)) {
    throw new Error("Enter a valid email address.");
  }
  const payload: Record<string, unknown> = {
    customer_name: input.customerName.trim(),
    phone_number: phoneNumber,
    lead_source: input.source,
    interested_properties: input.interestedProperties,
  };
  if (email) payload.email = email;
  if (input.preferredPlotSize?.trim()) payload.preferred_plot_size = input.preferredPlotSize.trim();
  if (input.minBudget !== undefined) payload.min_budget = input.minBudget;
  if (input.maxBudget !== undefined) payload.max_budget = input.maxBudget;
  if (input.initialEnquiryNotes?.trim()) payload.initial_enquiry_notes = input.initialEnquiryNotes.trim();
  const data = await request("clients", { method: "POST", body: payload });
  if (!isRecord(data) || !isRecord(data.client)) {
    throw new Error("The clients API did not return the created client.");
  }
  return parseClient(data.client);
}

export async function updateClient(
  clientId: string,
  input: Partial<ClientUpdate>,
  currentClient: SalesClient,
): Promise<SalesClient> {
  const payload: Record<string, unknown> = {};
  if (input.status !== undefined) payload.lead_status = input.status;
  if (input.followUpRemarks !== undefined) payload.follow_up_remarks = input.followUpRemarks;
  if (Object.keys(payload).length === 0) throw new Error("Provide a client status or follow-up remark to update.");
  const data = await request(`clients/${encodeURIComponent(clientId)}`, {
    method: "PATCH",
    body: payload,
  });
  if (!isRecord(data) || !isRecord(data.client) || data.client._id !== clientId) {
    throw new Error("The clients API did not return the updated client.");
  }
  return {
    ...currentClient,
    status: input.status ?? currentClient.status,
    followUpRemarks: input.followUpRemarks ?? currentClient.followUpRemarks,
  };
}

export async function fetchClient(clientId: string): Promise<SalesClient> {
  const data = await request(`clients/${encodeURIComponent(clientId)}`);
  if (!isRecord(data) || !isRecord(data.client)) {
    throw new Error("The clients API did not return the requested client.");
  }
  return parseClient(data.client);
}

