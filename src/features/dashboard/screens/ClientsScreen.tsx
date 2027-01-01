import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  FlatList,
  Linking,
  Modal,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  ChevronDown,
  ChevronUp,
  Mail,
  MessageCircle,
  Phone,
  Plus,
  Search,
  UserRoundPlus,
  X,
} from "lucide-react-native";
import {
  createClient,
  fetchClients,
  updateClient,
} from "../../../api/clientsApi";
import type {
  ClientSource,
  ClientStatus,
  SalesClient,
} from "../../../api/clientsApi";
import {
  fetchProperties,
  type Pagination,
  type Property,
} from "../../../api/inventoryApi";
import { colors } from "../../../theme";
import {
  isValidEmail,
  isValidIndianMobileNumber,
  sanitizeIndianMobileInput,
} from "../../../utils/validation";

const PAGE_SIZE = 20;
const clientSources: { value: ClientSource; label: string }[] = [
  { value: "walkin", label: "Walk-in" },
  { value: "website", label: "Website" },
  { value: "referral", label: "Referral" },
  { value: "broker", label: "Broker" },
  { value: "campaign", label: "Campaign" },
];
const clientStatuses: { value: ClientStatus; label: string }[] = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "site_visit", label: "Site Visit" },
  { value: "negotiation", label: "Negotiation" },
  { value: "converted", label: "Converted" },
  { value: "registry", label: "Registry" },
  { value: "lost", label: "Lost" },
];
const clientStatusTints: Record<
  ClientStatus,
  { text: string; background: string }
> = {
  new: { text: "#175CD3", background: "#EFF6FF" },
  contacted: { text: "#B54708", background: "#FFF7E8" },
  site_visit: { text: "#6941C6", background: "#F4F0FF" },
  negotiation: { text: "#B54708", background: "#FFF7E8" },
  converted: { text: "#087443", background: "#ECF8F1" },
  registry: { text: "#087443", background: "#ECF8F1" },
  lost: { text: "#B42318", background: "#FEF3F2" },
};

function clientStatusLabel(status: ClientStatus) {
  return clientStatuses.find((item) => item.value === status)?.label ?? status;
}

function clientSourceLabel(source: ClientSource) {
  return clientSources.find((item) => item.value === source)?.label ?? source;
}

function money(value?: number) {
  return value === undefined ? "—" : value.toLocaleString("en-IN");
}

function createdLabel(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? ""
    : date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function formatPropertyNames(client: SalesClient) {
  return client.interestedProperties
    .map((property) => property.name)
    .join(", ");
}

function invokeLink(url: string, onError: (message: string) => void) {
  Linking.openURL(url).catch((error: unknown) => {
    onError(
      error instanceof Error
        ? error.message
        : "No app is available to handle this action.",
    );
  });
}

function ContactActions({
  client,
  onActionError,
}: {
  client: SalesClient;
  onActionError: (message: string) => void;
}) {
  const phone = client.phoneNumber.replace(/[^\d]/g, "");
  const email = client.email?.trim();
  return (
    <View style={styles.contactActions}>
      <Pressable
        accessibilityRole="button"
        onPress={() => invokeLink(`https://wa.me/${phone}`, onActionError)}
        style={[styles.contactButton, styles.whatsappButton]}
      >
        <MessageCircle color={colors.white} size={16} />
        <Text style={styles.whatsappText}>WhatsApp</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        onPress={() => invokeLink(`tel:${client.phoneNumber}`, onActionError)}
        style={styles.contactButton}
      >
        <Phone color={colors.text} size={15} />
        <Text style={styles.contactButtonText}>Call</Text>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        disabled={!email}
        onPress={() =>
          email &&
          invokeLink(`mailto:${encodeURIComponent(email)}`, onActionError)
        }
        style={[styles.contactButton, !email && styles.disabledAction]}
      >
        <Mail color={colors.text} size={15} />
        <Text style={styles.contactButtonText}>Email</Text>
      </Pressable>
    </View>
  );
}

function ClientCard({
  client,
  onPress,
  onActionError,
}: {
  client: SalesClient;
  onPress: () => void;
  onActionError: (message: string) => void;
}) {
  const status = clientStatusTints[client.status];
  const propertyNames = formatPropertyNames(client);
  const budget =
    client.minBudget !== undefined || client.maxBudget !== undefined
      ? `Budget ₹${money(client.minBudget)}–₹${money(client.maxBudget)}`
      : undefined;
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.clientCard, pressed && styles.pressed]}
    >
      <View style={styles.clientHeading}>
        <Text numberOfLines={1} style={styles.clientName}>
          {client.customerName}
        </Text>
        <View
          style={[styles.statusPill, { backgroundColor: status.background }]}
        >
          <Text style={[styles.statusPillText, { color: status.text }]}>
            {clientStatusLabel(client.status)}
          </Text>
        </View>
      </View>
      <Text numberOfLines={2} style={styles.clientSummary}>
        {[
          clientSourceLabel(client.source),
          propertyNames,
          client.preferredPlotSize,
          budget,
        ]
          .filter(Boolean)
          .join(" · ") || "Enquiry details"}
      </Text>
      <Text numberOfLines={1} style={styles.clientPhone}>
        {client.phoneNumber}
      </Text>
      {client.followUpRemarks ? (
        <Text numberOfLines={2} style={styles.clientRemarks}>
          {client.followUpRemarks}
        </Text>
      ) : client.initialEnquiryNotes ? (
        <Text numberOfLines={2} style={styles.clientRemarks}>
          {client.initialEnquiryNotes}
        </Text>
      ) : null}
      <View style={styles.clientCardFooter}>
        {createdLabel(client.createdAt) ? (
          <Text style={styles.clientDate}>
            Added {createdLabel(client.createdAt)}
          </Text>
        ) : (
          <View />
        )}
        <View style={styles.cardActionIcons}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`WhatsApp ${client.customerName}`}
            onPress={(event) => {
              event.stopPropagation();
              invokeLink(
                `https://wa.me/${client.phoneNumber.replace(/[^\d]/g, "")}`,
                onActionError,
              );
            }}
            style={styles.iconAction}
          >
            <MessageCircle color={colors.green} size={16} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`Call ${client.customerName}`}
            onPress={(event) => {
              event.stopPropagation();
              invokeLink(`tel:${client.phoneNumber}`, onActionError);
            }}
            style={styles.iconAction}
          >
            <Phone color={colors.text} size={16} />
          </Pressable>
          <Text style={styles.chevron}>›</Text>
        </View>
      </View>
    </Pressable>
  );
}

function Field({
  label,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  multiline,
  required,
  maxLength,
}: {
  label: string;
  value: string;
  onChangeText: (value: string) => void;
  placeholder?: string;
  keyboardType?: "default" | "email-address" | "phone-pad" | "numeric";
  multiline?: boolean;
  required?: boolean;
  maxLength?: number;
}) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>
        {label}
        {required ? " *" : ""}
      </Text>
      <TextInput
        autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
        keyboardType={keyboardType ?? "default"}
        maxLength={maxLength}
        multiline={multiline}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#98A2B3"
        style={[styles.input, multiline && styles.multilineInput]}
        value={value}
      />
    </View>
  );
}

function ChoiceChips<T extends string>({
  items,
  selected,
  onSelect,
}: {
  items: { value: T; label: string }[];
  selected: T;
  onSelect: (value: T) => void;
}) {
  return (
    <View style={styles.choices}>
      {items.map((item) => {
        const active = selected === item.value;
        return (
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: active }}
            key={item.value}
            onPress={() => onSelect(item.value)}
            style={[styles.choice, active && styles.choiceActive]}
          >
            <Text
              style={[styles.choiceText, active && styles.choiceTextActive]}
            >
              {item.label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AddClientSheet({
  onClose,
  onCreated,
}: {
  onClose: () => void;
  onCreated: (client: SalesClient) => void;
}) {
  const [customerName, setCustomerName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [email, setEmail] = useState("");
  const [source, setSource] = useState<ClientSource>("walkin");
  const [properties, setProperties] = useState<Property[]>([]);
  const [propertiesOpen, setPropertiesOpen] = useState(false);
  const [selectedProperties, setSelectedProperties] = useState<Property[]>([]);
  const [propertySearch, setPropertySearch] = useState("");
  const [debouncedPropertySearch, setDebouncedPropertySearch] = useState("");
  const [propertyPagination, setPropertyPagination] =
    useState<Pagination | null>(null);
  const [preferredPlotSize, setPreferredPlotSize] = useState("");
  const [minBudget, setMinBudget] = useState("");
  const [maxBudget, setMaxBudget] = useState("");
  const [initialEnquiryNotes, setInitialEnquiryNotes] = useState("");
  const [loadingProperties, setLoadingProperties] = useState(true);
  const [loadingMoreProperties, setLoadingMoreProperties] = useState(false);
  const [propertyError, setPropertyError] = useState("");
  const [propertyRetry, setPropertyRetry] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const propertyRequestGeneration = useRef(0);
  const loadingMorePropertiesRef = useRef(false);

  useEffect(() => {
    const timer = setTimeout(
      () => setDebouncedPropertySearch(propertySearch.trim()),
      300,
    );
    return () => clearTimeout(timer);
  }, [propertySearch]);

  useEffect(() => {
    const generation = ++propertyRequestGeneration.current;
    if (!propertiesOpen) return;
    const controller = new AbortController();
    setLoadingProperties(true);
    setLoadingMoreProperties(false);
    loadingMorePropertiesRef.current = false;
    setPropertyError("");
    fetchProperties({
      page: 1,
      limit: PAGE_SIZE,
      search: debouncedPropertySearch,
      signal: controller.signal,
    })
      .then((result) => {
        if (generation !== propertyRequestGeneration.current) return;
        setProperties(result.properties);
        setPropertyPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (
          generation === propertyRequestGeneration.current &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setPropertyError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load properties.",
          );
        }
      })
      .finally(() => {
        if (
          !controller.signal.aborted &&
          generation === propertyRequestGeneration.current
        ) {
          setLoadingProperties(false);
        }
      });
    return () => controller.abort();
  }, [debouncedPropertySearch, propertiesOpen, propertyRetry]);

  const toggleProperty = (property: Property) => {
    setSelectedProperties((current) =>
      current.some((selected) => selected.id === property.id)
        ? current.filter((selected) => selected.id !== property.id)
        : [...current, property],
    );
  };

  const loadMoreProperties = async () => {
    if (
      !propertyPagination?.hasNextPage ||
      loadingProperties ||
      loadingMorePropertiesRef.current
    ) {
      return;
    }
    const generation = propertyRequestGeneration.current;
    const searchTerm = debouncedPropertySearch;
    loadingMorePropertiesRef.current = true;
    setLoadingMoreProperties(true);
    setPropertyError("");
    try {
      const result = await fetchProperties({
        page: propertyPagination.page + 1,
        limit: PAGE_SIZE,
        search: searchTerm,
      });
      if (generation !== propertyRequestGeneration.current) return;
      setProperties((current) => {
        const existing = new Set(current.map((property) => property.id));
        return [
          ...current,
          ...result.properties.filter((property) => !existing.has(property.id)),
        ];
      });
      setPropertyPagination(result.pagination);
    } catch (requestError) {
      if (generation === propertyRequestGeneration.current) {
        setPropertyError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load more properties.",
        );
      }
    } finally {
      if (generation === propertyRequestGeneration.current) {
        loadingMorePropertiesRef.current = false;
        setLoadingMoreProperties(false);
      }
    }
  };

  const submit = async () => {
    if (!customerName.trim() || !phoneNumber.trim()) {
      setError("Enter the customer name and phone number.");
      return;
    }
    if (!isValidIndianMobileNumber(phoneNumber)) {
      setError("Enter a valid 10-digit Indian mobile number.");
      return;
    }
    if (email.trim() && !isValidEmail(email)) {
      setError("Enter a valid email address.");
      return;
    }
    const min = minBudget.trim() ? Number(minBudget) : undefined;
    const max = maxBudget.trim() ? Number(maxBudget) : undefined;
    if (min !== undefined && (!Number.isFinite(min) || min < 0)) {
      setError("Minimum budget must be a non-negative number.");
      return;
    }
    if (
      max !== undefined &&
      (!Number.isFinite(max) || max < 0 || (min !== undefined && max < min))
    ) {
      setError(
        "Maximum budget must be non-negative and not less than minimum budget.",
      );
      return;
    }
    setSaving(true);
    setError("");
    try {
      const client = await createClient({
        customerName,
        phoneNumber,
        email: email || undefined,
        source,
        interestedProperties: selectedProperties.map((property) => property.id),
        preferredPlotSize: preferredPlotSize || undefined,
        minBudget: min,
        maxBudget: max,
        initialEnquiryNotes: initialEnquiryNotes || undefined,
      });
      onCreated(client);
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not save this client.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={styles.modalBackdrop}
        />
        <View style={styles.formSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderCopy}>
              <Text style={styles.sheetTitle}>Add client</Text>
              <Text style={styles.sheetSubtitle}>
                Record enquiry details and interests.
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={styles.closeButton}
            >
              <X color={colors.muted} size={21} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.formContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <Field
              label="Customer name"
              onChangeText={setCustomerName}
              placeholder="Customer full name"
              required
              value={customerName}
            />
            <Field
              label="Phone / WhatsApp"
              keyboardType="phone-pad"
              onChangeText={(value) =>
                setPhoneNumber(sanitizeIndianMobileInput(value))
              }
              placeholder="10-digit mobile number"
              required
              value={phoneNumber}
            />
            <Field
              label="Email address"
              keyboardType="email-address"
              onChangeText={setEmail}
              maxLength={254}
              placeholder="client@example.com"
              value={email}
            />
            <Text style={styles.fieldLabel}>Client source *</Text>
            <ChoiceChips
              items={clientSources}
              onSelect={setSource}
              selected={source}
            />
            <Text style={styles.fieldLabel}>Interested properties</Text>
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ expanded: propertiesOpen }}
              onPress={() => setPropertiesOpen((open) => !open)}
              style={styles.propertyPickerToggle}
            >
              <Text
                style={[
                  styles.propertyPickerToggleText,
                  selectedProperties.length > 0 &&
                    styles.propertyPickerToggleSelected,
                ]}
              >
                {selectedProperties.length
                  ? `${selectedProperties.length} selected`
                  : "Select interested properties"}
              </Text>
              {propertiesOpen ? (
                <ChevronUp color={colors.muted} size={17} />
              ) : (
                <ChevronDown color={colors.muted} size={17} />
              )}
            </Pressable>
            {selectedProperties.length ? (
              <View style={styles.selectedProperties}>
                {selectedProperties.map((property) => (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Remove ${property.name}`}
                    key={property.id}
                    onPress={() => toggleProperty(property)}
                    style={styles.selectedProperty}
                  >
                    <Text numberOfLines={1} style={styles.selectedPropertyName}>
                      {property.name}
                    </Text>
                    <X color={colors.green} size={13} />
                  </Pressable>
                ))}
              </View>
            ) : null}
            {propertiesOpen ? (
              <>
                <View style={styles.propertySearch}>
                  <Search color={colors.muted} size={16} />
                  <TextInput
                    accessibilityLabel="Search properties"
                    onChangeText={(value) => {
                      setPropertySearch(value);
                      setPropertyPagination(null);
                      setPropertyError("");
                      setLoadingProperties(true);
                    }}
                    placeholder="Search property name, city, code…"
                    placeholderTextColor="#98A2B3"
                    returnKeyType="search"
                    style={styles.propertySearchInput}
                    value={propertySearch}
                  />
                  {propertySearch ? (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityLabel="Clear property search"
                      hitSlop={8}
                      onPress={() => setPropertySearch("")}
                    >
                      <X color={colors.muted} size={15} />
                    </Pressable>
                  ) : null}
                </View>
                <View style={styles.propertySelector}>
                  <ScrollView
                    keyboardShouldPersistTaps="handled"
                    nestedScrollEnabled
                    style={styles.propertyResults}
                  >
                    {properties.map((property) => {
                      const selected = selectedProperties.some(
                        (item) => item.id === property.id,
                      );
                      return (
                        <Pressable
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          key={property.id}
                          onPress={() => toggleProperty(property)}
                          style={styles.propertyResultRow}
                        >
                          <View style={styles.propertyResultCopy}>
                            <Text
                              numberOfLines={1}
                              style={styles.propertyResultName}
                            >
                              {property.name}
                            </Text>
                            <Text
                              numberOfLines={1}
                              style={styles.propertyResultSub}
                            >
                              {[property.code, property.city, property.location]
                                .filter(Boolean)
                                .join(" · ") || "Property"}
                            </Text>
                          </View>
                          <View
                            style={[
                              styles.propertyCheckbox,
                              selected && styles.propertyCheckboxSelected,
                            ]}
                          >
                            {selected ? (
                              <Text style={styles.propertyCheckmark}>✓</Text>
                            ) : null}
                          </View>
                        </Pressable>
                      );
                    })}
                    {loadingProperties ? (
                      <ActivityIndicator
                        color={colors.green}
                        style={styles.propertyLoading}
                      />
                    ) : null}
                    {!loadingProperties &&
                    !properties.length &&
                    !propertyError ? (
                      <Text style={styles.helperText}>
                        No matching properties found.
                      </Text>
                    ) : null}
                    {propertyError ? (
                      <View style={styles.propertyErrorRow}>
                        <Text style={styles.formError}>{propertyError}</Text>
                        <Pressable
                          accessibilityRole="button"
                          onPress={() =>
                            setPropertyRetry((attempt) => attempt + 1)
                          }
                        >
                          <Text style={styles.propertyRetry}>Retry</Text>
                        </Pressable>
                      </View>
                    ) : null}
                    {propertyPagination?.hasNextPage ? (
                      <Pressable
                        accessibilityRole="button"
                        disabled={loadingMoreProperties}
                        onPress={loadMoreProperties}
                        style={styles.propertyLoadMore}
                      >
                        {loadingMoreProperties ? (
                          <ActivityIndicator color={colors.green} />
                        ) : (
                          <Text style={styles.propertyLoadMoreText}>
                            Load more properties
                          </Text>
                        )}
                      </Pressable>
                    ) : null}
                  </ScrollView>
                </View>
              </>
            ) : null}
            <Field
              label="Preferred plot size"
              onChangeText={setPreferredPlotSize}
              placeholder="e.g. 2,400 sq ft corner"
              value={preferredPlotSize}
            />
            <View style={styles.rowFields}>
              <View style={styles.halfField}>
                <Field
                  label="Min budget (₹)"
                  keyboardType="numeric"
                  onChangeText={setMinBudget}
                  placeholder="0"
                  value={minBudget}
                />
              </View>
              <View style={styles.halfField}>
                <Field
                  label="Max budget (₹)"
                  keyboardType="numeric"
                  onChangeText={setMaxBudget}
                  placeholder="0"
                  value={maxBudget}
                />
              </View>
            </View>
            <Field
              label="Initial enquiry notes"
              multiline
              onChangeText={setInitialEnquiryNotes}
              placeholder="Preferences, timeline, visit availability…"
              value={initialEnquiryNotes}
            />
            {error ? <Text style={styles.formError}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={saving}
              onPress={submit}
              style={[styles.primaryButton, saving && styles.disabledAction]}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Save client</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function ClientDetailSheet({
  client,
  onClose,
  onUpdated,
}: {
  client: SalesClient;
  onClose: () => void;
  onUpdated: (client: SalesClient) => void;
}) {
  const [status, setStatus] = useState(client.status);
  const [followUpRemarks, setFollowUpRemarks] = useState(
    client.followUpRemarks,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [toastMessage, setToastMessage] = useState("");
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const dirty =
    status !== client.status || followUpRemarks !== client.followUpRemarks;
  const propertyNames = formatPropertyNames(client);

  useEffect(
    () => () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    },
    [],
  );

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(""), 2500);
  };

  const save = async () => {
    setSaving(true);
    setError("");
    try {
      const updated = await updateClient(
        client.id,
        { status, followUpRemarks },
        client,
      );
      onUpdated(updated);
      showToast("Changes saved successfully");
    } catch (requestError) {
      setError(
        requestError instanceof Error
          ? requestError.message
          : "Could not save changes.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          onPress={onClose}
          style={styles.modalBackdrop}
        />
        <View style={styles.detailSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View style={styles.sheetHeaderCopy}>
              <Text style={styles.sheetTitle}>{client.customerName}</Text>
              <Text numberOfLines={1} style={styles.sheetSubtitle}>
                {clientSourceLabel(client.source)}
                {propertyNames ? ` · ${propertyNames}` : ""}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              onPress={onClose}
              style={styles.closeButton}
            >
              <X color={colors.muted} size={21} />
            </Pressable>
          </View>
          <ScrollView
            contentContainerStyle={styles.detailContent}
            keyboardShouldPersistTaps="handled"
          >
            <ContactActions client={client} onActionError={showToast} />
            <View style={styles.infoCard}>
              <InfoValue label="Phone" value={client.phoneNumber} />
              <InfoValue
                label="Added on"
                value={createdLabel(client.createdAt) || "—"}
              />
              <InfoValue
                label="Budget range"
                value={
                  client.minBudget === undefined &&
                  client.maxBudget === undefined
                    ? "—"
                    : `₹${money(client.minBudget)}–₹${money(client.maxBudget)}`
                }
              />
              <InfoValue
                label="Preferred size"
                value={client.preferredPlotSize || "—"}
              />
              <InfoValue label="Email" value={client.email || "—"} wide />
            </View>
            {propertyNames ? (
              <InfoValue
                label="Interested properties"
                value={propertyNames}
                wide
              />
            ) : null}
            {client.initialEnquiryNotes ? (
              <InfoValue
                label="Initial enquiry notes"
                value={client.initialEnquiryNotes}
                wide
              />
            ) : null}
            <Text style={styles.fieldLabel}>Client status</Text>
            <View style={styles.statusChoices}>
              {clientStatuses.map((clientStatus) => {
                const active = status === clientStatus.value;
                return (
                  <Pressable
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    key={clientStatus.value}
                    onPress={() => setStatus(clientStatus.value)}
                    style={[styles.choice, active && styles.statusChoiceActive]}
                  >
                    <Text
                      style={[
                        styles.choiceText,
                        active && styles.statusChoiceTextActive,
                      ]}
                    >
                      {clientStatus.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
            <Field
              label="Follow-up remarks"
              multiline
              onChangeText={setFollowUpRemarks}
              placeholder="Add a note about the latest conversation…"
              value={followUpRemarks}
            />
            {error ? <Text style={styles.formError}>{error}</Text> : null}
            <Pressable
              accessibilityRole="button"
              disabled={!dirty || saving}
              onPress={save}
              style={[
                styles.primaryButton,
                (!dirty || saving) && styles.disabledAction,
              ]}
            >
              {saving ? (
                <ActivityIndicator color={colors.white} />
              ) : (
                <Text style={styles.primaryButtonText}>Save changes</Text>
              )}
            </Pressable>
          </ScrollView>
        </View>
        {toastMessage ? (
          <View
            accessibilityLiveRegion="polite"
            pointerEvents="none"
            style={styles.toast}
          >
            <Text style={styles.toastText}>{toastMessage}</Text>
          </View>
        ) : null}
      </View>
    </Modal>
  );
}

function InfoValue({
  label,
  value,
  wide,
}: {
  label: string;
  value: string;
  wide?: boolean;
}) {
  return (
    <View style={[styles.infoValue, wide && styles.infoValueWide]}>
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoText}>{value}</Text>
    </View>
  );
}

export function ClientsScreen() {
  const [clients, setClients] = useState<SalesClient[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ClientStatus | "all">("all");
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [showAdd, setShowAdd] = useState(false);
  const [selectedClient, setSelectedClient] = useState<SalesClient | null>(
    null,
  );
  const [toastMessage, setToastMessage] = useState("");
  const loadingMoreRef = useRef(false);
  const requestGeneration = useRef(0);
  const toastTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    },
    [],
  );

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    const generation = ++requestGeneration.current;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    setClients([]);
    setPagination(null);
    setLoadingMore(false);
    setRefreshing(false);
    loadingMoreRef.current = false;
    fetchClients({
      page: 1,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      signal: controller.signal,
    })
      .then((result) => {
        if (generation !== requestGeneration.current) return;
        setClients(result.clients);
        setPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (
          generation === requestGeneration.current &&
          !(requestError instanceof Error && requestError.name === "AbortError")
        ) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "Could not load clients.",
          );
        }
      })
      .finally(() => {
        if (
          !controller.signal.aborted &&
          generation === requestGeneration.current
        )
          setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, retry]);

  const loadMore = async () => {
    if (!pagination?.hasNextPage || loading || loadingMoreRef.current) return;
    const generation = requestGeneration.current;
    const query = debouncedSearch;
    loadingMoreRef.current = true;
    setLoadingMore(true);
    setError("");
    try {
      const result = await fetchClients({
        page: pagination.page + 1,
        limit: PAGE_SIZE,
        search: query,
      });
      if (generation !== requestGeneration.current) return;
      setClients((current) => {
        const existingIds = new Set(current.map((client) => client.id));
        return [
          ...current,
          ...result.clients.filter((client) => !existingIds.has(client.id)),
        ];
      });
      setPagination(result.pagination);
    } catch (requestError) {
      if (generation === requestGeneration.current) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not load more clients.",
        );
      }
    } finally {
      if (generation === requestGeneration.current) {
        loadingMoreRef.current = false;
        setLoadingMore(false);
      }
    }
  };

  const refresh = async () => {
    const generation = ++requestGeneration.current;
    loadingMoreRef.current = false;
    setRefreshing(true);
    setError("");
    try {
      const result = await fetchClients({
        page: 1,
        limit: PAGE_SIZE,
        search: debouncedSearch,
      });
      if (generation !== requestGeneration.current) return;
      setClients(result.clients);
      setPagination(result.pagination);
    } catch (requestError) {
      if (generation === requestGeneration.current) {
        setError(
          requestError instanceof Error
            ? requestError.message
            : "Could not refresh clients.",
        );
      }
    } finally {
      if (generation === requestGeneration.current) setRefreshing(false);
    }
  };

  const visibleClients = useMemo(
    () =>
      statusFilter === "all"
        ? clients
        : clients.filter((client) => client.status === statusFilter),
    [clients, statusFilter],
  );
  const convertedCount = clients.filter(
    (client) => client.status === "converted",
  ).length;

  const updateClientInList = (updatedClient: SalesClient) => {
    setClients((current) =>
      current.map((client) =>
        client.id === updatedClient.id ? updatedClient : client,
      ),
    );
    setSelectedClient(updatedClient);
  };

  const showToast = (message: string) => {
    setToastMessage(message);
    if (toastTimeoutRef.current) clearTimeout(toastTimeoutRef.current);
    toastTimeoutRef.current = setTimeout(() => setToastMessage(""), 2500);
  };

  const addCreatedClient = (client: SalesClient) => {
    setShowAdd(false);
    setClients((current) => [
      client,
      ...current.filter((item) => item.id !== client.id),
    ]);
    setPagination((current) =>
      current ? { ...current, totalItems: current.totalItems + 1 } : current,
    );
    showToast("Client added successfully");
  };

  const renderClient = ({ item }: { item: SalesClient }) => (
    <ClientCard
      client={item}
      onActionError={showToast}
      onPress={() => setSelectedClient(item)}
    />
  );

  return (
    <View style={styles.screen}>
      <FlatList
        data={visibleClients}
        keyExtractor={(item) => item.id}
        onEndReached={loadMore}
        onEndReachedThreshold={0.45}
        refreshControl={
          <RefreshControl
            onRefresh={refresh}
            refreshing={refreshing}
            tintColor={colors.green}
          />
        }
        renderItem={renderClient}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View>
            <Text style={styles.screenTitle}>Clients</Text>
            <Text style={styles.screenSubtitle}>
              {visibleClients.length} shown · {convertedCount} converted ·{" "}
              {pagination?.totalItems ?? "—"} total assigned
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => setShowAdd(true)}
              style={styles.addButton}
            >
              <Plus color={colors.white} size={18} />
              <Text style={styles.addButtonText}>Add Client</Text>
            </Pressable>
            <View style={styles.searchBox}>
              <Search color={colors.muted} size={18} />
              <TextInput
                accessibilityLabel="Search clients"
                onChangeText={(value) => {
                  setSearch(value);
                  setPagination(null);
                }}
                placeholder="Search client, phone, email, source…"
                placeholderTextColor="#98A2B3"
                returnKeyType="search"
                style={styles.searchInput}
                value={search}
              />
              {search ? (
                <Pressable onPress={() => setSearch("")} hitSlop={8}>
                  <X color={colors.muted} size={16} />
                </Pressable>
              ) : null}
            </View>
            <ScrollView
              horizontal
              contentContainerStyle={styles.filterRow}
              showsHorizontalScrollIndicator={false}
            >
              {[{ value: "all" as const, label: "All" }, ...clientStatuses].map(
                (status) => {
                  const active = statusFilter === status.value;
                  return (
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: active }}
                      key={status.value}
                      onPress={() => setStatusFilter(status.value)}
                      style={[
                        styles.filterChip,
                        active && styles.filterChipActive,
                      ]}
                    >
                      <Text
                        style={[
                          styles.filterChipText,
                          active && styles.filterChipTextActive,
                        ]}
                      >
                        {status.label}
                      </Text>
                    </Pressable>
                  );
                },
              )}
            </ScrollView>
          </View>
        }
        ListEmptyComponent={
          loading ? (
            <View style={styles.emptyState}>
              <ActivityIndicator color={colors.green} />
              <Text style={styles.emptyText}>Loading clients…</Text>
            </View>
          ) : error ? (
            <View style={styles.emptyState}>
              <Text style={styles.errorText}>{error}</Text>
              <Pressable
                onPress={() => setRetry((value) => value + 1)}
                style={styles.retryButton}
              >
                <Text style={styles.retryText}>Try again</Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.emptyState}>
              <UserRoundPlus color={colors.muted} size={28} />
              <Text style={styles.emptyTitle}>No clients found</Text>
              <Text style={styles.emptyText}>
                Try another search or add a client.
              </Text>
            </View>
          )
        }
        ListFooterComponent={
          <View style={styles.listFooter}>
            {loadingMore ? <ActivityIndicator color={colors.green} /> : null}
            {error && clients.length > 0 ? (
              <Text style={styles.inlineError}>{error}</Text>
            ) : null}
            {pagination?.hasNextPage && !loadingMore ? (
              <Pressable
                accessibilityRole="button"
                onPress={loadMore}
                style={styles.loadMoreButton}
              >
                <Text style={styles.loadMoreText}>Load more clients</Text>
              </Pressable>
            ) : null}
          </View>
        }
      />
      {showAdd ? (
        <AddClientSheet
          onClose={() => setShowAdd(false)}
          onCreated={addCreatedClient}
        />
      ) : null}
      {selectedClient ? (
        <ClientDetailSheet
          key={selectedClient.id}
          client={selectedClient}
          onClose={() => setSelectedClient(null)}
          onUpdated={updateClientInList}
        />
      ) : null}
      {toastMessage ? (
        <View
          accessibilityLiveRegion="polite"
          pointerEvents="none"
          style={styles.toast}
        >
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  toast: {
    alignSelf: "center",
    backgroundColor: "#172B23",
    borderRadius: 10,
    bottom: 14,
    elevation: 5,
    left: 18,
    paddingHorizontal: 16,
    paddingVertical: 12,
    position: "absolute",
    right: 18,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.18,
    shadowRadius: 6,
  },
  toastText: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "600",
    textAlign: "center",
  },
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 18,
    paddingBottom: 24,
    flexGrow: 1,
  },
  screenTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  screenSubtitle: { color: colors.muted, fontSize: 12, marginTop: 4 },
  addButton: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 11,
    flexDirection: "row",
    gap: 8,
    height: 45,
    justifyContent: "center",
    marginTop: 14,
  },
  addButtonText: { color: colors.white, fontSize: 13, fontWeight: "700" },
  progressCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 14,
    padding: 14,
  },
  progressHeading: { flexDirection: "row", justifyContent: "space-between" },
  progressLabel: { color: colors.muted, fontSize: 11 },
  progressValue: { color: colors.green, fontSize: 11, fontWeight: "700" },
  progressTrack: {
    backgroundColor: "#E8EDF2",
    borderRadius: 4,
    height: 8,
    marginTop: 9,
    overflow: "hidden",
  },
  progressFill: { backgroundColor: colors.green, borderRadius: 4, height: 8 },
  searchBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.borderInput,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    gap: 9,
    marginTop: 15,
    minHeight: 44,
    paddingHorizontal: 11,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontSize: 12,
    minHeight: 42,
    paddingVertical: 0,
  },
  filterRow: { gap: 7, paddingVertical: 12 },
  filterChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 9,
  },
  filterChipActive: { backgroundColor: colors.navy, borderColor: colors.navy },
  filterChipText: { color: "#475467", fontSize: 10, fontWeight: "500" },
  filterChipTextActive: { color: colors.white, fontWeight: "700" },
  clientCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 9,
    padding: 13,
  },
  clientHeading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
  clientName: { color: colors.text, flex: 1, fontSize: 13, fontWeight: "700" },
  statusPill: { borderRadius: 12, paddingHorizontal: 8, paddingVertical: 4 },
  statusPillText: { fontSize: 9, fontWeight: "700" },
  clientSummary: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 6,
  },
  clientPhone: { color: colors.text, fontSize: 10, marginTop: 5 },
  clientRemarks: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 5,
  },
  clientCardFooter: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 10,
  },
  clientDate: { color: colors.muted, fontSize: 9 },
  cardActionIcons: { alignItems: "center", flexDirection: "row", gap: 7 },
  iconAction: {
    alignItems: "center",
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    height: 34,
    justifyContent: "center",
    width: 36,
  },
  chevron: { color: colors.muted, fontSize: 23, marginLeft: 2 },
  pressed: { opacity: 0.84 },
  emptyState: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 185,
    paddingHorizontal: 20,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 9,
  },
  emptyText: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 7,
    textAlign: "center",
  },
  errorText: { color: colors.error, fontSize: 12, textAlign: "center" },
  retryButton: {
    backgroundColor: "#EAF4ED",
    borderRadius: 8,
    marginTop: 10,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  retryText: { color: colors.green, fontSize: 11, fontWeight: "700" },
  listFooter: { alignItems: "center", minHeight: 25, paddingTop: 10 },
  inlineError: { color: colors.error, fontSize: 11, paddingVertical: 8 },
  loadMoreButton: {
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    marginVertical: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  loadMoreText: { color: colors.green, fontSize: 11, fontWeight: "700" },
  modalRoot: { flex: 1, justifyContent: "flex-end" },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(17, 24, 39, 0.48)",
  },
  formSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: "94%",
    overflow: "hidden",
  },
  detailSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 22,
    borderTopRightRadius: 22,
    maxHeight: "90%",
    overflow: "hidden",
  },
  sheetHandle: {
    alignSelf: "center",
    backgroundColor: "#CBD5E1",
    borderRadius: 3,
    height: 5,
    marginTop: 9,
    width: 34,
  },
  sheetHeader: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 64,
    paddingHorizontal: 17,
  },
  sheetHeaderCopy: { flex: 1, paddingRight: 8 },
  sheetTitle: { color: colors.text, fontSize: 17, fontWeight: "700" },
  sheetSubtitle: { color: colors.muted, fontSize: 11, marginTop: 4 },
  closeButton: {
    alignItems: "center",
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  formContent: { padding: 17, paddingBottom: 30 },
  detailContent: { padding: 17, paddingBottom: 30 },
  field: { marginBottom: 13 },
  fieldLabel: { color: colors.text, fontSize: 10, marginBottom: 6 },
  input: {
    backgroundColor: colors.white,
    borderColor: colors.borderInput,
    borderRadius: 10,
    borderWidth: 1,
    color: colors.text,
    fontSize: 12,
    minHeight: 43,
    paddingHorizontal: 11,
    paddingVertical: 9,
  },
  multilineInput: { minHeight: 78, textAlignVertical: "top" },
  choices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 14,
    marginTop: 2,
  },
  choice: {
    backgroundColor: colors.white,
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    paddingHorizontal: 11,
    paddingVertical: 8,
  },
  choiceActive: { backgroundColor: "#EAF4ED", borderColor: "#9CC8AA" },
  choiceText: { color: "#475467", fontSize: 10 },
  choiceTextActive: { color: colors.green, fontWeight: "700" },
  propertyPickerToggle: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.borderInput,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 8,
    minHeight: 42,
    paddingHorizontal: 11,
  },
  propertyPickerToggleText: {
    color: colors.muted,
    fontSize: 11,
  },
  propertyPickerToggleSelected: {
    color: colors.text,
    fontWeight: "600",
  },
  selectedProperties: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 9,
  },
  selectedProperty: {
    alignItems: "center",
    backgroundColor: "#EAF4ED",
    borderColor: "#9CC8AA",
    borderRadius: 15,
    borderWidth: 1,
    flexDirection: "row",
    gap: 6,
    maxWidth: "100%",
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  selectedPropertyName: {
    color: colors.green,
    fontSize: 10,
    fontWeight: "600",
    flexShrink: 1,
  },
  propertySearch: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.borderInput,
    borderRadius: 9,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    marginBottom: 7,
    minHeight: 40,
    paddingHorizontal: 10,
  },
  propertySearchInput: {
    color: colors.text,
    flex: 1,
    fontSize: 11,
    minHeight: 38,
    paddingVertical: 0,
  },
  propertySelector: {
    borderColor: colors.border,
    borderRadius: 9,
    borderWidth: 1,
    marginBottom: 14,
    overflow: "hidden",
  },
  propertyResults: {
    maxHeight: 205,
  },
  propertyResultRow: {
    alignItems: "center",
    borderBottomColor: colors.border,
    borderBottomWidth: StyleSheet.hairlineWidth,
    flexDirection: "row",
    gap: 8,
    minHeight: 49,
    paddingHorizontal: 10,
    paddingVertical: 7,
  },
  propertyResultCopy: {
    flex: 1,
  },
  propertyResultName: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "600",
  },
  propertyResultSub: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 3,
  },
  propertyCheckbox: {
    alignItems: "center",
    borderColor: colors.borderInput,
    borderRadius: 5,
    borderWidth: 1,
    height: 19,
    justifyContent: "center",
    width: 19,
  },
  propertyCheckboxSelected: {
    backgroundColor: colors.green,
    borderColor: colors.green,
  },
  propertyCheckmark: {
    color: colors.white,
    fontSize: 12,
    fontWeight: "700",
    lineHeight: 15,
  },
  propertyLoading: {
    marginVertical: 12,
  },
  propertyErrorRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
    paddingHorizontal: 10,
  },
  propertyRetry: {
    color: colors.green,
    fontSize: 10,
    fontWeight: "700",
  },
  propertyLoadMore: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 38,
  },
  propertyLoadMoreText: {
    color: colors.green,
    fontSize: 10,
    fontWeight: "700",
  },
  helperText: { color: colors.muted, fontSize: 10, marginBottom: 14 },
  rowFields: { flexDirection: "row", gap: 10 },
  halfField: { flex: 1 },
  formError: {
    color: colors.error,
    fontSize: 11,
    lineHeight: 16,
    marginBottom: 11,
  },
  primaryButton: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 10,
    height: 46,
    justifyContent: "center",
    marginTop: 2,
  },
  primaryButtonText: { color: colors.white, fontSize: 12, fontWeight: "700" },
  disabledAction: { opacity: 0.55 },
  contactActions: { flexDirection: "row", gap: 8, marginBottom: 15 },
  contactButton: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.borderInput,
    borderRadius: 10,
    borderWidth: 1,
    flex: 1,
    flexDirection: "row",
    gap: 6,
    height: 42,
    justifyContent: "center",
  },
  whatsappButton: {
    backgroundColor: colors.green,
    borderColor: colors.green,
    flex: 1.5,
  },
  whatsappText: { color: colors.white, fontSize: 10, fontWeight: "700" },
  contactButtonText: { color: colors.text, fontSize: 10 },
  infoCard: {
    backgroundColor: "#F6F8FA",
    borderRadius: 12,
    flexDirection: "row",
    flexWrap: "wrap",
    marginBottom: 14,
    padding: 13,
    rowGap: 13,
  },
  infoValue: { marginBottom: 12, width: "48%" },
  infoValueWide: { width: "100%" },
  infoLabel: { color: colors.muted, fontSize: 10 },
  infoText: { color: colors.text, fontSize: 11, lineHeight: 16, marginTop: 3 },
  statusChoices: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 7,
    marginBottom: 15,
  },
  statusChoiceActive: {
    backgroundColor: colors.navy,
    borderColor: colors.navy,
  },
  statusChoiceTextActive: { color: colors.white, fontWeight: "700" },
});
