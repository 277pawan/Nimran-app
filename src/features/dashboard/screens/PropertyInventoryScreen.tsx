import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Image,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import {
  ArrowLeft,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Grid2X2,
  Image as ImageIcon,
  LockKeyhole,
  MapPin,
  Ruler,
  Search,
  Rows3,
  X,
} from "lucide-react-native";
import {
  bookPlot,
  fetchPlot,
  fetchPlots,
  fetchProperties,
  InventoryApiError,
  lockPlot,
  type Pagination,
  type Plot,
  type PlotSummary,
  type Property,
  releasePlotLock,
} from "../../../api/inventoryApi";
import { colors } from "../../../theme";

const PAGE_SIZE = 20;
const statusFilters = ["all", "available", "locked", "booked", "sold"] as const;
type StatusFilter = (typeof statusFilters)[number];
type ViewMode = "grid" | "list";
type InventoryStatus = "available" | "locked" | "booked" | "sold";

function isInventoryStatus(status: string): status is InventoryStatus {
  return status === "available" || status === "locked" || status === "booked" || status === "sold";
}

const statusColors: Record<string, { foreground: string; background: string; border: string }> = {
  available: { foreground: "#087443", background: "#ECF8F1", border: "#A6E5C0" },
  locked: { foreground: "#B54708", background: "#FFF8E7", border: "#F6D278" },
  booked: { foreground: "#175CD3", background: "#EFF6FF", border: "#B2D2FF" },
  sold: { foreground: "#475467", background: "#F2F4F7", border: "#D0D5DD" },
};

function formatCurrency(value?: number) {
  return value === undefined ? "Not provided" : `₹${value.toLocaleString("en-IN")}`;
}

function formatNumber(value?: number) {
  return value === undefined ? "—" : value.toLocaleString("en-IN");
}

function formatCountdown(seconds: number) {
  const minutes = Math.floor(seconds / 60);
  const remainingSeconds = seconds % 60;
  return `${String(minutes).padStart(2, "0")}:${String(remainingSeconds).padStart(2, "0")}`;
}

function readableStatus(status: string) {
  return status ? status.charAt(0).toUpperCase() + status.slice(1) : "Unknown";
}

function isAbortError(error: unknown) {
  return error instanceof Error && error.name === "AbortError";
}

function SearchBox({
  value,
  onChangeText,
  placeholder,
}: {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
}) {
  return (
    <View style={styles.searchBox}>
      <Search color={colors.muted} size={18} />
      <TextInput
        accessibilityLabel={placeholder}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#98A2B3"
        returnKeyType="search"
        style={styles.searchInput}
        value={value}
      />
      {value ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Clear search"
          onPress={() => onChangeText("")}
          hitSlop={8}
        >
          <X color={colors.muted} size={16} />
        </Pressable>
      ) : null}
    </View>
  );
}

function EmptyImage({
  property,
  height,
}: {
  property: Property;
  height: number;
}) {
  return (
    <View style={[styles.imageFallback, { height }]}>
      <Building2 color="#D8E9DB" size={38} strokeWidth={1.4} />
      <Text style={styles.imageFallbackTitle}>{property.name}</Text>
      <Text style={styles.imageFallbackLocation}>
        {[property.location, property.city].filter(Boolean).join(" · ") || "Property image coming soon"}
      </Text>
    </View>
  );
}

function PropertyImageCarousel({ property }: { property: Property }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [failedImages, setFailedImages] = useState<string[]>([]);
  const validImages = property.images.filter((image) => !failedImages.includes(image));
  const image = validImages[activeIndex % Math.max(validImages.length, 1)];

  if (!image) return <EmptyImage height={156} property={property} />;

  return (
    <View style={styles.propertyImageWrap}>
      <Image
        onError={() => setFailedImages((current) => [...current, image])}
        resizeMode="cover"
        source={{ uri: image }}
        style={styles.propertyImage}
      />
      <View style={styles.imageShade} />
      <View style={styles.propertyImageCopy}>
        <Text numberOfLines={1} style={styles.propertyImageTitle}>
          {property.name}
        </Text>
        <View style={styles.propertyImageLocationRow}>
          <MapPin color={colors.white} size={12} />
          <Text numberOfLines={1} style={styles.propertyImageLocation}>
            {[property.location, property.city].filter(Boolean).join(", ") || "Location not provided"}
          </Text>
        </View>
      </View>
      {validImages.length > 1 ? (
        <>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Previous property image"
            onPress={() => setActiveIndex((activeIndex + validImages.length - 1) % validImages.length)}
            style={[styles.carouselArrow, styles.carouselArrowLeft]}
          >
            <ChevronLeft color={colors.white} size={18} />
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Next property image"
            onPress={() => setActiveIndex((activeIndex + 1) % validImages.length)}
            style={[styles.carouselArrow, styles.carouselArrowRight]}
          >
            <ChevronRight color={colors.white} size={18} />
          </Pressable>
          <View style={styles.carouselDots}>
            {validImages.map((source, index) => (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={`Show property image ${index + 1}`}
                key={`${source}-${index}`}
                onPress={() => setActiveIndex(index)}
                style={[styles.carouselDot, index === activeIndex && styles.carouselDotActive]}
              />
            ))}
          </View>
        </>
      ) : null}
    </View>
  );
}

function PropertyCard({
  property,
  onPress,
}: {
  property: Property;
  onPress: () => void;
}) {
  return (
    <View style={styles.propertyCard}>
      <PropertyImageCarousel property={property} />
      <Pressable
        accessibilityRole="button"
        onPress={onPress}
        style={({ pressed }) => [styles.propertyCardFooter, pressed && styles.pressed]}
      >
        <View style={styles.propertyMeta}>
          <Text style={styles.propertyMetaLabel}>Project</Text>
          <Text numberOfLines={1} style={styles.propertyMetaValue}>
            {property.code || "Code not provided"}
          </Text>
        </View>
        <View style={styles.propertyMetaRight}>
          <Text style={styles.propertyRate}>
            {property.rate === undefined
              ? "Rate not provided"
              : `${formatCurrency(property.rate)} / sq ft${property.commissionPercent === undefined ? "" : ` · ${property.commissionPercent}% comm.`}`}
          </Text>
          <Text style={styles.propertyOpenLink}>View plots  ›</Text>
        </View>
      </Pressable>
    </View>
  );
}

function LoadingState({ label }: { label: string }) {
  return (
    <View style={styles.centerState}>
      <ActivityIndicator color={colors.green} size="large" />
      <Text style={styles.stateText}>{label}</Text>
    </View>
  );
}

function ErrorState({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <View style={styles.centerState}>
      <Text style={styles.errorTitle}>Couldn’t load inventory</Text>
      <Text style={styles.stateText}>{message}</Text>
      <Pressable accessibilityRole="button" onPress={onRetry} style={styles.retryButton}>
        <Text style={styles.retryButtonText}>Try again</Text>
      </Pressable>
    </View>
  );
}

function PropertyListings({ onSelect }: { onSelect: (property: Property) => void }) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [properties, setProperties] = useState<Property[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (search.trim() !== debouncedSearch) {
      setLoading(true);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetchProperties({
      page,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      signal: controller.signal,
    })
      .then((result) => {
        setProperties((current) =>
          page === 1 ? result.properties : [...current, ...result.properties],
        );
        setPagination(result.pagination);
      })
      .catch((requestError: unknown) => {
        if (!isAbortError(requestError)) {
          setError(requestError instanceof Error ? requestError.message : "Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, page, retry, search]);

  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    setProperties([]);
    setPagination(null);
    setLoading(true);
  };

  return (
    <ScrollView
      contentContainerStyle={styles.listingContent}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.screenTitle}>Property listings & plot inventory</Text>
      <Text style={styles.screenSubtitle}>
        Explore projects and check plot availability across your portfolio.
      </Text>
      <SearchBox
        onChangeText={updateSearch}
        placeholder="Search name, code, RERA ID or location"
        value={search}
      />

      {error && properties.length === 0 ? (
        <ErrorState message={error} onRetry={() => setRetry((current) => current + 1)} />
      ) : null}
      {loading && properties.length === 0 && !error ? (
        <LoadingState label="Loading properties…" />
      ) : null}
      {!loading && !error && properties.length === 0 ? (
        <View style={styles.emptyState}>
          <Building2 color={colors.muted} size={28} />
          <Text style={styles.emptyTitle}>No properties found</Text>
          <Text style={styles.stateText}>Try a different name, code, or location.</Text>
        </View>
      ) : null}
      {properties.map((property) => (
        <PropertyCard
          key={property.id}
          onPress={() => onSelect(property)}
          property={property}
        />
      ))}
      {error && properties.length > 0 ? (
        <View style={styles.inlineError}>
          <Text style={styles.inlineErrorText}>{error}</Text>
          <Pressable onPress={() => setRetry((current) => current + 1)}>
            <Text style={styles.retryButtonText}>Retry</Text>
          </Pressable>
        </View>
      ) : null}
      {pagination?.hasNextPage ? (
        <Pressable
          accessibilityRole="button"
          disabled={loading}
          onPress={() => setPage((current) => current + 1)}
          style={styles.loadMoreButton}
        >
          {loading ? <ActivityIndicator color={colors.green} /> : <Text style={styles.loadMoreText}>Load more properties</Text>}
        </Pressable>
      ) : null}
    </ScrollView>
  );
}

function StatusSummary({ summary }: { summary: PlotSummary }) {
  const counts = {
    available: summary.available,
    locked: summary.locked ?? Math.max(0, summary.total - summary.available - summary.booked - summary.sold),
    booked: summary.booked,
    sold: summary.sold,
  };
  return (
    <View style={styles.statusSummary}>
      {(["available", "locked", "booked", "sold"] as const).map((status) => {
        const palette = statusColors[status];
        return (
          <View
            key={status}
            style={[
              styles.statusSummaryCard,
              { backgroundColor: palette.background, borderColor: palette.border },
            ]}
          >
            <View style={styles.statusSummaryHeading}>
              <View style={[styles.statusDot, { backgroundColor: palette.foreground }]} />
              <Text numberOfLines={1} style={[styles.statusSummaryLabel, { color: palette.foreground }]}>
                {readableStatus(status)}
              </Text>
            </View>
            <Text style={[styles.statusSummaryValue, { color: palette.foreground }]}>
              {formatNumber(counts[status])}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

function PlotStatus({ status }: { status: string }) {
  const palette = statusColors[status] ?? statusColors.sold;
  return (
    <View style={[styles.plotStatus, { backgroundColor: palette.background }]}>
      <View style={[styles.statusDot, { backgroundColor: palette.foreground }]} />
      <Text style={[styles.plotStatusText, { color: palette.foreground }]}>
        {readableStatus(status)}
      </Text>
    </View>
  );
}

function PlotCard({
  plot,
  mode,
  onPress,
}: {
  plot: Plot;
  mode: ViewMode;
  onPress: () => void;
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageUri = plot.images[0];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Plot ${plot.plotNumber}, ${readableStatus(plot.bookingStatus)}`}
      onPress={onPress}
      style={({ pressed }) => [
        mode === "grid" ? styles.plotCard : styles.plotListCard,
        pressed && styles.pressed,
      ]}
    >
      {mode === "grid" ? (
        <View style={styles.plotImageWrap}>
          {imageUri && !imageFailed ? (
            <Image
              onError={() => setImageFailed(true)}
              resizeMode="cover"
              source={{ uri: imageUri }}
              style={styles.plotImage}
            />
          ) : (
            <View style={styles.plotImageFallback}>
              <ImageIcon color="#668776" size={23} />
              <Text style={styles.plotImageFallbackText}>Plot image</Text>
            </View>
          )}
        </View>
      ) : null}
      <View style={mode === "grid" ? styles.plotCardBody : styles.plotListBody}>
        <View style={styles.plotCardHeading}>
          <View style={styles.plotNameCopy}>
            <Text numberOfLines={1} style={styles.plotNumber}>{plot.plotNumber}</Text>
            <Text numberOfLines={1} style={styles.plotDimensionShort}>
              {plot.dimension || (plot.area ? `${formatNumber(plot.area)} sq ft` : "Plot details")}
            </Text>
          </View>
          <PlotStatus status={plot.bookingStatus} />
        </View>
        <Text numberOfLines={1} style={styles.plotAttribute}>
          {plot.area === undefined ? "Area not provided" : `${formatNumber(plot.area)} sq ft`}
          {plot.facing ? ` · ${readableStatus(plot.facing)}` : ""}
          {plot.isCornerPlot ? " · Corner" : ""}
        </Text>
        <Text numberOfLines={1} style={styles.plotPrice}>
          {formatCurrency(plot.price)}
        </Text>
        <Text style={styles.plotTapHint}>
          {plot.bookingStatus === "available" ? "View details and booking options" : "View plot details"}
        </Text>
      </View>
    </Pressable>
  );
}

function PlotDetailSheet({
  plot,
  property,
  onClose,
  onPlotUpdated,
  onRefreshPlot,
}: {
  plot: Plot;
  property: Property;
  onClose: () => void;
  onPlotUpdated: (plot: Plot) => void;
  onRefreshPlot: () => Promise<Plot>;
}) {
  const [locallyLocked, setLocallyLocked] = useState(false);
  const [busyAction, setBusyAction] = useState<"lock" | "release" | "book" | null>(null);
  const [actionError, setActionError] = useState("");
  const [localNow, setLocalNow] = useState(Date.now());
  const commissionRate = plot.commissionPercent ?? property.commissionPercent;
  const commission =
    plot.price !== undefined && commissionRate !== undefined
      ? (plot.price * commissionRate) / 100
      : undefined;
  const isAvailable = plot.bookingStatus === "available";
  const isLocked = plot.bookingStatus === "locked";
  const expiresAt = plot.lockExpiresAt ? Date.parse(plot.lockExpiresAt) : Number.NaN;
  const hasValidExpiry = Number.isFinite(expiresAt);
  const serverNow = localNow + (plot.serverTimeOffsetMs ?? 0);
  const secondsRemaining = hasValidExpiry
    ? Math.max(0, Math.ceil((expiresAt - serverNow) / 1000))
    : undefined;
  const lockExpired = secondsRemaining === 0;
  const ownsActiveLock = locallyLocked && isLocked && !lockExpired;

  useEffect(() => {
    if (!isLocked || !hasValidExpiry) return;
    setLocalNow(Date.now());
    const timer = setInterval(() => setLocalNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [hasValidExpiry, isLocked]);

  const updatePlot = (updatedPlot: Plot) => {
    setActionError("");
    onPlotUpdated(updatedPlot);
  };

  const refreshAfterConflict = async () => {
    try {
      const currentPlot = await onRefreshPlot();
      setLocallyLocked(false);
      updatePlot(currentPlot);
      const expiry = currentPlot.lockExpiresAt
        ? ` Lock expires at ${new Date(currentPlot.lockExpiresAt).toLocaleTimeString()}.`
        : "";
      Alert.alert(
        "Plot status changed",
        `This plot is currently ${readableStatus(currentPlot.bookingStatus)}.${expiry}`,
      );
    } catch (error) {
      setActionError(
        error instanceof Error
          ? `The lock conflicted, but the latest plot status could not be loaded: ${error.message}`
          : "The lock conflicted, but the latest plot status could not be loaded.",
      );
    }
  };

  const handleActionError = async (
    error: unknown,
    action: "lock" | "release" | "book",
  ) => {
    if (error instanceof InventoryApiError && error.status === 409) {
      await refreshAfterConflict();
      return;
    }
    if (error instanceof InventoryApiError && error.status === 403) {
      setActionError(
        action === "release"
          ? "Only the user who created this lock can release it."
          : "You do not have permission to complete this action.",
      );
      return;
    }
    setActionError(error instanceof Error ? error.message : "The action failed. Please try again.");
  };

  const handleLock = async () => {
    setBusyAction("lock");
    setActionError("");
    try {
      const lockedPlot = await lockPlot(plot.id);
      setLocallyLocked(lockedPlot.bookingStatus === "locked");
      updatePlot(lockedPlot);
    } catch (error) {
      await handleActionError(error, "lock");
    } finally {
      setBusyAction(null);
    }
  };

  const handleRelease = async () => {
    setBusyAction("release");
    setActionError("");
    try {
      const releasedPlot = await releasePlotLock(plot.id);
      setLocallyLocked(false);
      updatePlot(releasedPlot);
    } catch (error) {
      await handleActionError(error, "release");
    } finally {
      setBusyAction(null);
    }
  };

  const handleBooking = async () => {
    setBusyAction("book");
    setActionError("");
    try {
      const bookedPlot = await bookPlot(plot.id);
      setLocallyLocked(false);
      updatePlot(bookedPlot);
    } catch (error) {
      await handleActionError(error, "book");
    } finally {
      setBusyAction(null);
    }
  };

  const refreshExpiredLock = async () => {
    setBusyAction("release");
    setActionError("");
    try {
      setLocallyLocked(false);
      updatePlot(await onRefreshPlot());
    } catch (error) {
      setActionError(error instanceof Error ? error.message : "Could not refresh this plot.");
    } finally {
      setBusyAction(null);
    }
  };

  return (
    <Modal animationType="slide" onRequestClose={onClose} transparent visible>
      <View style={styles.modalRoot}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Close plot details"
          onPress={onClose}
          style={styles.modalBackdrop}
        />
        <View style={styles.detailSheet}>
          <View style={styles.sheetHandle} />
          <View style={styles.sheetHeader}>
            <View style={styles.sheetTitleCopy}>
              <Text style={styles.sheetTitle}>Plot {plot.plotNumber}</Text>
              <Text numberOfLines={1} style={styles.sheetSubtitle}>
                {property.name} · {plot.dimension || "Plot"} · {readableStatus(plot.bookingStatus)}
              </Text>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Close plot details"
              hitSlop={10}
              onPress={onClose}
              style={styles.closeButton}
            >
              <X color={colors.muted} size={21} />
            </Pressable>
          </View>

          <ScrollView
            contentContainerStyle={styles.sheetScrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}
          >
            <View style={styles.detailGrid}>
              <DetailValue label="List price" value={formatCurrency(plot.price)} />
              <DetailValue
                label="Area"
                value={plot.area === undefined ? "Not provided" : `${formatNumber(plot.area)} sq ft`}
              />
              <DetailValue label="Dimensions" value={plot.dimension || "Not provided"} />
              <DetailValue
                label="Facing"
                value={plot.isCornerPlot ? "Corner" : plot.facing ? readableStatus(plot.facing) : "Not provided"}
              />
              <DetailValue
                label="Road width"
                value={plot.roadWidth === undefined ? "Not provided" : `${formatNumber(plot.roadWidth)} ft`}
              />
              <DetailValue
                label="Est. commission"
                value={commission === undefined ? "Not provided" : formatCurrency(commission)}
                emphasized
              />
            </View>

            <View style={styles.statusDetailCard}>
              <View style={styles.bookingHeader}>
                <Text style={styles.bookingTitle}>Plot status</Text>
                <PlotStatus status={plot.bookingStatus} />
              </View>
              <Text style={styles.bookingDescription}>
                {isAvailable
                  ? "This plot is currently available. You can review it with your client before reserving."
                  : `This plot is ${plot.bookingStatus}. Buyer and reservation details are not included in the current API response.`}
              </Text>
            </View>

            {isAvailable ? (
              <View style={styles.actionSection}>
                <View style={styles.availableActions}>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busyAction !== null}
                    onPress={handleLock}
                    style={[
                      styles.lockButton,
                      styles.availableActionButton,
                      busyAction !== null && styles.actionDisabled,
                    ]}
                  >
                    {busyAction === "lock" ? (
                      <ActivityIndicator color="#B54708" />
                    ) : (
                      <>
                        <LockKeyhole color="#B54708" size={17} />
                        <Text style={styles.lockButtonText}>Lock 15 Min</Text>
                      </>
                    )}
                  </Pressable>
                  <Pressable
                    accessibilityRole="button"
                    disabled={busyAction !== null}
                    onPress={handleBooking}
                    style={[
                      styles.bookButton,
                      styles.availableActionButton,
                      busyAction !== null && styles.actionDisabled,
                    ]}
                  >
                    {busyAction === "book" ? (
                      <ActivityIndicator color={colors.white} />
                    ) : (
                      <>
                        <CheckCircle2 color={colors.white} size={18} />
                        <Text style={styles.bookButtonText}>Book Plot</Text>
                      </>
                    )}
                  </Pressable>
                </View>
                <Text style={styles.actionFootnote}>
                  Book directly, or lock this plot for 15 minutes first. The lock countdown uses the API Date header when available.
                </Text>
              </View>
            ) : isLocked ? (
              <View style={styles.actionSection}>
                <View style={styles.lockCountdown}>
                  <LockKeyhole color="#B54708" size={17} />
                  <Text style={styles.lockCountdownText}>
                    {secondsRemaining === undefined
                      ? "This plot is locked"
                      : lockExpired
                        ? "Lock expired — refresh plot status"
                        : `Lock expires in ${formatCountdown(secondsRemaining)}`}
                  </Text>
                </View>
                {ownsActiveLock ? (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      disabled={busyAction !== null}
                      onPress={handleRelease}
                      style={[styles.releaseButton, busyAction !== null && styles.actionDisabled]}
                    >
                      {busyAction === "release" ? (
                        <ActivityIndicator color={colors.green} />
                      ) : (
                        <Text style={styles.releaseButtonText}>Release Lock</Text>
                      )}
                    </Pressable>
                    <Pressable
                      accessibilityRole="button"
                      disabled={busyAction !== null}
                      onPress={handleBooking}
                      style={[styles.bookButton, busyAction !== null && styles.actionDisabled]}
                    >
                      {busyAction === "book" ? (
                        <ActivityIndicator color={colors.white} />
                      ) : (
                        <>
                          <CheckCircle2 color={colors.white} size={18} />
                          <Text style={styles.bookButtonText}>Book Plot</Text>
                        </>
                      )}
                    </Pressable>
                  </>
                ) : lockExpired ? (
                  <Pressable
                    accessibilityRole="button"
                    disabled={busyAction !== null}
                    onPress={refreshExpiredLock}
                    style={[styles.releaseButton, busyAction !== null && styles.actionDisabled]}
                  >
                    <Text style={styles.releaseButtonText}>Refresh status</Text>
                  </Pressable>
                ) : (
                  <>
                    <Pressable
                      accessibilityRole="button"
                      disabled={busyAction !== null}
                      onPress={handleLock}
                      style={[styles.releaseButton, busyAction !== null && styles.actionDisabled]}
                    >
                      {busyAction === "lock" ? (
                        <ActivityIndicator color={colors.green} />
                      ) : (
                        <Text style={styles.releaseButtonText}>Check my lock</Text>
                      )}
                    </Pressable>
                    <Text style={styles.actionFootnote}>
                      Only the user who created this lock can release it or complete its booking. Checking your lock won’t extend its expiry.
                    </Text>
                  </>
                )}
              </View>
            ) : null}
            {actionError ? <Text style={styles.actionError}>{actionError}</Text> : null}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}

function DetailValue({
  label,
  value,
  emphasized,
}: {
  label: string;
  value: string;
  emphasized?: boolean;
}) {
  return (
    <View style={styles.detailValue}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={[styles.detailText, emphasized && styles.detailEmphasis]}>{value}</Text>
    </View>
  );
}

function PropertyPlots({
  property,
  onBack,
}: {
  property: Property;
  onBack: () => void;
}) {
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const [mode, setMode] = useState<ViewMode>("grid");
  const [plots, setPlots] = useState<Plot[]>([]);
  const [pagination, setPagination] = useState<Pagination | null>(null);
  const [summary, setSummary] = useState<PlotSummary | null>(null);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [selectedPlot, setSelectedPlot] = useState<Plot | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search.trim()), 350);
    return () => clearTimeout(timer);
  }, [search]);

  useEffect(() => {
    if (search.trim() !== debouncedSearch) {
      setLoading(true);
      return;
    }
    const controller = new AbortController();
    setLoading(true);
    setError("");
    fetchPlots({
      propertyId: property.id,
      page,
      limit: PAGE_SIZE,
      search: debouncedSearch,
      bookingStatus: statusFilter === "all" ? undefined : statusFilter,
      signal: controller.signal,
    })
      .then((result) => {
        setPlots((current) =>
          page === 1 ? result.plots : [...current, ...result.plots],
        );
        setPagination(result.pagination);
        setSummary(result.plotSummary);
      })
      .catch((requestError: unknown) => {
        if (!isAbortError(requestError)) {
          setError(requestError instanceof Error ? requestError.message : "Please try again.");
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [debouncedSearch, page, property.id, retry, search, statusFilter]);

  const updateSearch = (value: string) => {
    setSearch(value);
    setPage(1);
    setPlots([]);
    setPagination(null);
    setSummary(null);
    setLoading(true);
  };

  const changeStatus = (status: StatusFilter) => {
    setStatusFilter(status);
    setPage(1);
    setPlots([]);
    setPagination(null);
    setSummary(null);
    setLoading(true);
  };

  const handlePlotUpdated = (updatedPlot: Plot) => {
    const previousPlot = plots.find((plot) => plot.id === updatedPlot.id);
    setPlots((current) =>
      statusFilter !== "all" && statusFilter !== updatedPlot.bookingStatus
        ? current.filter((plot) => plot.id !== updatedPlot.id)
        : current.map((plot) => (plot.id === updatedPlot.id ? updatedPlot : plot)),
    );
    if (previousPlot && previousPlot.bookingStatus !== updatedPlot.bookingStatus) {
      setSummary((current) => {
        if (!current) return current;
        const counts = {
          available: current.available,
          locked:
            current.locked ??
            Math.max(0, current.total - current.available - current.booked - current.sold),
          booked: current.booked,
          sold: current.sold,
        };
        if (isInventoryStatus(previousPlot.bookingStatus)) {
          counts[previousPlot.bookingStatus] = Math.max(0, counts[previousPlot.bookingStatus] - 1);
        }
        if (isInventoryStatus(updatedPlot.bookingStatus)) {
          counts[updatedPlot.bookingStatus] += 1;
        }
        return { ...current, ...counts };
      });
    }
    setSelectedPlot(updatedPlot);
  };

  const changeView = (view: ViewMode) => setMode(view);

  return (
    <>
      <ScrollView
        contentContainerStyle={styles.plotsContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Pressable accessibilityRole="button" onPress={onBack} style={styles.backButton}>
          <ArrowLeft color={colors.green} size={18} />
          <Text style={styles.backButtonText}>All properties</Text>
        </Pressable>
        <View style={styles.projectHeader}>
          <View style={styles.projectNameRow}>
            <View style={styles.projectIcon}>
              <Building2 color={colors.green} size={20} />
            </View>
            <View style={styles.projectNameCopy}>
              <Text style={styles.projectName}>{property.name}</Text>
              {property.code || property.reraId ? (
                <Text style={styles.projectCode}>
                  {[property.code, property.reraId ? `RERA ${property.reraId}` : undefined]
                    .filter(Boolean)
                    .join(" · ")}
                </Text>
              ) : null}
            </View>
          </View>
          <View style={styles.projectLocationRow}>
            <MapPin color={colors.muted} size={13} />
            <Text style={styles.projectLocation}>
              {[property.location, property.city].filter(Boolean).join(", ") || "Location not provided"}
            </Text>
          </View>
          {property.description ? (
            <Text numberOfLines={2} style={styles.projectDescription}>{property.description}</Text>
          ) : null}
          {property.amenities.length ? (
            <Text numberOfLines={1} style={styles.amenities}>
              {property.amenities.map((amenity) => readableStatus(amenity)).join(" · ")}
            </Text>
          ) : null}
        </View>

        {summary ? <StatusSummary summary={summary} /> : null}
        <View style={styles.sectionDivider} />
        <SearchBox
          onChangeText={updateSearch}
          placeholder="Search plot #, dimension, facing or status"
          value={search}
        />
        <ScrollView
          horizontal
          contentContainerStyle={styles.filtersContent}
          showsHorizontalScrollIndicator={false}
        >
          {statusFilters.map((status) => {
            const active = statusFilter === status;
            return (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: active }}
                key={status}
                onPress={() => changeStatus(status)}
                style={[styles.filterChip, active && styles.filterChipActive]}
              >
                <Text style={[styles.filterChipText, active && styles.filterChipTextActive]}>
                  {status === "all" ? "All plots" : readableStatus(status)}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        <View style={styles.viewToolbar}>
          <Text style={styles.resultsCount}>
            {pagination ? `${formatNumber(pagination.totalItems)} plots` : "Plot inventory"}
          </Text>
          <View style={styles.viewSwitch}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Grid view"
              accessibilityState={{ selected: mode === "grid" }}
              onPress={() => changeView("grid")}
              style={[styles.viewButton, mode === "grid" && styles.viewButtonActive]}
            >
              <Grid2X2 color={mode === "grid" ? colors.green : colors.muted} size={16} />
              <Text style={[styles.viewButtonText, mode === "grid" && styles.viewButtonTextActive]}>Grid</Text>
            </Pressable>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="List view"
              accessibilityState={{ selected: mode === "list" }}
              onPress={() => changeView("list")}
              style={[styles.viewButton, mode === "list" && styles.viewButtonActive]}
            >
              <Rows3 color={mode === "list" ? colors.green : colors.muted} size={16} />
              <Text style={[styles.viewButtonText, mode === "list" && styles.viewButtonTextActive]}>List</Text>
            </Pressable>
          </View>
        </View>

        {error && plots.length === 0 ? (
          <ErrorState message={error} onRetry={() => setRetry((current) => current + 1)} />
        ) : null}
        {loading && plots.length === 0 && !error ? <LoadingState label="Loading plots…" /> : null}
        {!loading && !error && plots.length === 0 ? (
          <View style={styles.emptyState}>
            <Ruler color={colors.muted} size={28} />
            <Text style={styles.emptyTitle}>No plots match</Text>
            <Text style={styles.stateText}>Try another search or availability filter.</Text>
          </View>
        ) : null}
        <View style={mode === "grid" ? styles.plotGrid : styles.plotList}>
          {plots.map((plot) => (
            <PlotCard
              key={plot.id}
              mode={mode}
              onPress={() => setSelectedPlot(plot)}
              plot={plot}
            />
          ))}
        </View>
        {error && plots.length > 0 ? (
          <View style={styles.inlineError}>
            <Text style={styles.inlineErrorText}>{error}</Text>
            <Pressable onPress={() => setRetry((current) => current + 1)}>
              <Text style={styles.retryButtonText}>Retry</Text>
            </Pressable>
          </View>
        ) : null}
        {pagination?.hasNextPage ? (
          <Pressable
            accessibilityRole="button"
            disabled={loading}
            onPress={() => setPage((current) => current + 1)}
            style={styles.loadMoreButton}
          >
            {loading ? <ActivityIndicator color={colors.green} /> : <Text style={styles.loadMoreText}>Load more plots</Text>}
          </Pressable>
        ) : null}
      </ScrollView>
      {selectedPlot ? (
        <PlotDetailSheet
          key={selectedPlot.id}
          onClose={() => setSelectedPlot(null)}
          onPlotUpdated={handlePlotUpdated}
          onRefreshPlot={() => fetchPlot(selectedPlot.id)}
          plot={selectedPlot}
          property={property}
        />
      ) : null}
    </>
  );
}

export function PropertyInventoryScreen() {
  const [selectedProperty, setSelectedProperty] = useState<Property | null>(null);
  return selectedProperty ? (
    <PropertyPlots
      key={selectedProperty.id}
      onBack={() => setSelectedProperty(null)}
      property={selectedProperty}
    />
  ) : (
    <PropertyListings onSelect={setSelectedProperty} />
  );
}

const styles = StyleSheet.create({
  listingContent: {
    paddingBottom: 24,
    paddingHorizontal: 14,
    paddingTop: 20,
  },
  screenTitle: {
    color: colors.text,
    fontSize: 22,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  screenSubtitle: {
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    marginTop: 5,
  },
  searchBox: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.borderInput,
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    gap: 10,
    minHeight: 46,
    paddingHorizontal: 12,
  },
  searchInput: {
    color: colors.text,
    flex: 1,
    fontSize: 13,
    minHeight: 44,
    paddingVertical: 0,
  },
  propertyCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 16,
    overflow: "hidden",
  },
  propertyImageWrap: {
    height: 156,
    overflow: "hidden",
    position: "relative",
  },
  propertyImage: {
    height: "100%",
    width: "100%",
  },
  imageShade: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(10, 25, 18, 0.34)",
  },
  propertyImageCopy: {
    bottom: 15,
    left: 15,
    position: "absolute",
    right: 15,
  },
  propertyImageTitle: {
    color: colors.white,
    fontSize: 18,
    fontWeight: "700",
    textShadowColor: "rgba(0,0,0,0.2)",
    textShadowRadius: 4,
  },
  propertyImageLocationRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
    marginTop: 4,
  },
  propertyImageLocation: {
    color: colors.white,
    flexShrink: 1,
    fontSize: 12,
  },
  imageFallback: {
    alignItems: "center",
    backgroundColor: "#194A35",
    justifyContent: "center",
    overflow: "hidden",
    paddingHorizontal: 20,
  },
  imageFallbackTitle: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "700",
    marginTop: 8,
    textAlign: "center",
  },
  imageFallbackLocation: {
    color: "#D8E9DB",
    fontSize: 12,
    marginTop: 3,
    textAlign: "center",
  },
  carouselArrow: {
    alignItems: "center",
    backgroundColor: "rgba(17, 24, 39, 0.45)",
    borderRadius: 16,
    height: 32,
    justifyContent: "center",
    position: "absolute",
    top: 62,
    width: 32,
  },
  carouselArrowLeft: {
    left: 9,
  },
  carouselArrowRight: {
    right: 9,
  },
  carouselDots: {
    alignItems: "center",
    bottom: 7,
    flexDirection: "row",
    gap: 5,
    position: "absolute",
    right: 12,
  },
  carouselDot: {
    backgroundColor: "rgba(255,255,255,0.55)",
    borderRadius: 4,
    height: 6,
    width: 6,
  },
  carouselDotActive: {
    backgroundColor: colors.white,
    width: 15,
  },
  propertyCardFooter: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 60,
    paddingHorizontal: 15,
  },
  propertyMeta: {
    flex: 1,
    paddingRight: 8,
  },
  propertyMetaLabel: {
    color: colors.muted,
    fontSize: 10,
  },
  propertyMetaValue: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },
  propertyMetaRight: {
    alignItems: "flex-end",
  },
  propertyRate: {
    color: colors.muted,
    fontSize: 10,
  },
  propertyOpenLink: {
    color: colors.green,
    fontSize: 11,
    fontWeight: "700",
    marginTop: 3,
  },
  plotsContent: {
    paddingBottom: 24,
    paddingHorizontal: 14,
    paddingTop: 10,
  },
  backButton: {
    alignItems: "center",
    alignSelf: "flex-start",
    flexDirection: "row",
    gap: 6,
    minHeight: 35,
    paddingRight: 8,
  },
  backButtonText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "600",
  },
  projectHeader: {
    paddingBottom: 15,
    paddingTop: 5,
  },
  projectNameRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 10,
  },
  projectIcon: {
    alignItems: "center",
    backgroundColor: "#EAF4ED",
    borderRadius: 11,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  projectNameCopy: {
    flex: 1,
  },
  projectName: {
    color: colors.text,
    fontSize: 18,
    fontWeight: "700",
    letterSpacing: -0.3,
  },
  projectCode: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 2,
  },
  projectLocationRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: 5,
    marginTop: 10,
  },
  projectLocation: {
    color: colors.muted,
    fontSize: 12,
  },
  projectDescription: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 6,
  },
  amenities: {
    color: colors.green,
    fontSize: 10,
    marginTop: 6,
  },
  statusSummary: {
    flexDirection: "row",
    gap: 7,
  },
  statusSummaryCard: {
    borderRadius: 12,
    borderWidth: 1,
    flex: 1,
    minHeight: 65,
    justifyContent: "center",
    paddingHorizontal: 7,
    paddingVertical: 8,
  },
  statusSummaryHeading: {
    alignItems: "center",
    flexDirection: "row",
    gap: 4,
  },
  statusDot: {
    borderRadius: 4,
    height: 7,
    width: 7,
  },
  statusSummaryLabel: {
    fontSize: 9,
    fontWeight: "600",
  },
  statusSummaryValue: {
    fontSize: 18,
    fontWeight: "700",
    marginTop: 4,
  },
  sectionDivider: {
    backgroundColor: colors.border,
    height: 1,
    marginVertical: 14,
  },
  filtersContent: {
    gap: 7,
    paddingVertical: 12,
  },
  filterChip: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 12,
    paddingVertical: 8,
  },
  filterChipActive: {
    backgroundColor: "#EAF4ED",
    borderColor: "#A6D3B4",
  },
  filterChipText: {
    color: colors.muted,
    fontSize: 11,
    fontWeight: "500",
  },
  filterChipTextActive: {
    color: colors.green,
    fontWeight: "700",
  },
  viewToolbar: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
    marginTop: 2,
  },
  resultsCount: {
    color: colors.muted,
    fontSize: 12,
    fontWeight: "600",
  },
  viewSwitch: {
    backgroundColor: "#F1F4F7",
    borderRadius: 9,
    flexDirection: "row",
    padding: 3,
  },
  viewButton: {
    alignItems: "center",
    borderRadius: 7,
    flexDirection: "row",
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 6,
  },
  viewButtonActive: {
    backgroundColor: colors.white,
  },
  viewButtonText: {
    color: colors.muted,
    fontSize: 10,
  },
  viewButtonTextActive: {
    color: colors.green,
    fontWeight: "600",
  },
  plotGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: 11,
  },
  plotList: {
    gap: 10,
  },
  plotCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 13,
    borderWidth: 1,
    overflow: "hidden",
    width: "48.5%",
  },
  plotListCard: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 13,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 102,
    padding: 11,
  },
  plotImageWrap: {
    height: 82,
    overflow: "hidden",
  },
  plotImage: {
    height: "100%",
    width: "100%",
  },
  plotImageFallback: {
    alignItems: "center",
    backgroundColor: "#EAF2ED",
    flex: 1,
    justifyContent: "center",
  },
  plotImageFallbackText: {
    color: "#668776",
    fontSize: 9,
    marginTop: 3,
  },
  plotCardBody: {
    padding: 10,
  },
  plotListBody: {
    flex: 1,
  },
  plotCardHeading: {
    alignItems: "flex-start",
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 4,
  },
  plotNameCopy: {
    flex: 1,
  },
  plotNumber: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  plotDimensionShort: {
    color: colors.muted,
    fontSize: 9,
    marginTop: 2,
  },
  plotStatus: {
    alignItems: "center",
    borderRadius: 12,
    flexDirection: "row",
    gap: 4,
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  plotStatusText: {
    fontSize: 8,
    fontWeight: "700",
  },
  plotAttribute: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 8,
  },
  plotPrice: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 3,
  },
  plotTapHint: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    color: colors.green,
    fontSize: 9,
    marginTop: 8,
    paddingTop: 7,
  },
  modalRoot: {
    flex: 1,
    justifyContent: "flex-end",
  },
  modalBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: "rgba(17, 24, 39, 0.48)",
  },
  detailSheet: {
    backgroundColor: colors.white,
    borderTopLeftRadius: 23,
    borderTopRightRadius: 23,
    maxHeight: "89%",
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
    minHeight: 62,
    paddingHorizontal: 17,
  },
  sheetTitleCopy: {
    flex: 1,
    paddingRight: 8,
  },
  sheetTitle: {
    color: colors.text,
    fontSize: 17,
    fontWeight: "700",
  },
  sheetSubtitle: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3,
  },
  closeButton: {
    alignItems: "center",
    height: 34,
    justifyContent: "center",
    width: 34,
  },
  sheetScrollContent: {
    paddingBottom: 28,
    paddingHorizontal: 17,
    paddingTop: 16,
  },
  detailGrid: {
    backgroundColor: "#F6F8FA",
    borderRadius: 13,
    flexDirection: "row",
    flexWrap: "wrap",
    padding: 13,
    rowGap: 15,
  },
  detailValue: {
    minHeight: 35,
    width: "50%",
  },
  detailLabel: {
    color: colors.muted,
    fontSize: 10,
  },
  detailText: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "600",
    marginTop: 3,
  },
  detailEmphasis: {
    color: colors.green,
  },
  statusDetailCard: {
    borderColor: colors.border,
    borderRadius: 13,
    borderWidth: 1,
    marginTop: 15,
    padding: 14,
  },
  bookingHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
  bookingTitle: {
    color: colors.text,
    fontSize: 12,
    fontWeight: "700",
  },
  bookingDescription: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 17,
    marginTop: 9,
  },
  actionSection: {
    marginTop: 17,
  },
  availableActions: {
    flexDirection: "row",
    gap: 9,
  },
  availableActionButton: {
    flex: 1,
  },
  lockCountdown: {
    alignItems: "center",
    backgroundColor: "#FFF8E7",
    borderRadius: 10,
    flexDirection: "row",
    gap: 8,
    minHeight: 42,
    paddingHorizontal: 11,
  },
  lockCountdownText: {
    color: "#9A4D00",
    flex: 1,
    fontSize: 12,
    fontWeight: "700",
  },
  lockButton: {
    alignItems: "center",
    backgroundColor: "#FFF9EB",
    borderColor: "#F79009",
    borderRadius: 11,
    borderWidth: 1,
    flexDirection: "row",
    gap: 8,
    height: 47,
    justifyContent: "center",
    marginTop: 0,
  },
  lockButtonText: {
    color: "#B54708",
    fontSize: 13,
    fontWeight: "700",
  },
  bookButton: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 11,
    flexDirection: "row",
    gap: 8,
    height: 47,
    justifyContent: "center",
  },
  bookButtonText: {
    color: colors.white,
    fontSize: 13,
    fontWeight: "700",
  },
  releaseButton: {
    alignItems: "center",
    backgroundColor: colors.white,
    borderColor: colors.borderInput,
    borderRadius: 11,
    borderWidth: 1,
    height: 45,
    justifyContent: "center",
    marginTop: 10,
  },
  releaseButtonText: {
    color: colors.green,
    fontSize: 13,
    fontWeight: "700",
  },
  actionDisabled: {
    opacity: 0.6,
  },
  actionError: {
    color: colors.error,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 10,
  },
  actionFootnote: {
    color: colors.muted,
    fontSize: 10,
    lineHeight: 15,
    marginTop: 12,
  },
  centerState: {
    alignItems: "center",
    justifyContent: "center",
    minHeight: 190,
    paddingHorizontal: 18,
  },
  stateText: {
    color: colors.muted,
    fontSize: 12,
    lineHeight: 18,
    marginTop: 8,
    textAlign: "center",
  },
  errorTitle: {
    color: colors.text,
    fontSize: 15,
    fontWeight: "700",
  },
  retryButton: {
    backgroundColor: "#EAF4ED",
    borderRadius: 9,
    marginTop: 12,
    paddingHorizontal: 16,
    paddingVertical: 9,
  },
  retryButtonText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "700",
  },
  emptyState: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 14,
    borderWidth: 1,
    marginTop: 18,
    paddingHorizontal: 18,
    paddingVertical: 26,
  },
  emptyTitle: {
    color: colors.text,
    fontSize: 14,
    fontWeight: "700",
    marginTop: 9,
  },
  inlineError: {
    alignItems: "center",
    backgroundColor: "#FEF3F2",
    borderRadius: 9,
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: 12,
    padding: 10,
  },
  inlineErrorText: {
    color: colors.error,
    flex: 1,
    fontSize: 11,
    paddingRight: 8,
  },
  loadMoreButton: {
    alignItems: "center",
    alignSelf: "center",
    borderColor: colors.border,
    borderRadius: 10,
    borderWidth: 1,
    justifyContent: "center",
    marginTop: 15,
    minHeight: 42,
    minWidth: 170,
    paddingHorizontal: 15,
  },
  loadMoreText: {
    color: colors.green,
    fontSize: 12,
    fontWeight: "700",
  },
  pressed: {
    opacity: 0.85,
  },
});
