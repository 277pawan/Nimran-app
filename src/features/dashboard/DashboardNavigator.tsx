import { useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import {
  Bell,
  CalendarDays,
  LayoutDashboard,
  Map,
  UserRound,
  UsersRound,
} from "lucide-react-native";
import { colors } from "../../theme";
import { HomeScreen } from "./screens/HomeScreen";
import { ClientsScreen } from "./screens/ClientsScreen";
import { PropertyInventoryScreen } from "./screens/PropertyInventoryScreen";
import { TabPlaceholderScreen } from "./screens/TabPlaceholderScreen";

export type DashboardTab = "Home" | "Clients" | "Meetings" | "Plots" | "Account";

type DashboardNavigatorProps = {
  displayName: string;
  onSignOut: () => void;
};

const tabs: {
  label: DashboardTab;
  icon: "home" | "clients" | "meetings" | "plots" | "account";
}[] = [
  { label: "Home", icon: "home" },
  { label: "Clients", icon: "clients" },
  { label: "Meetings", icon: "meetings" },
  { label: "Plots", icon: "plots" },
  { label: "Account", icon: "account" },
];

const tabIcons = {
  home: LayoutDashboard,
  clients: UsersRound,
  meetings: CalendarDays,
  plots: Map,
  account: UserRound,
};

function TabIcon({
  name,
  color,
}: {
  name: (typeof tabs)[number]["icon"];
  color: string;
}) {
  const Icon = tabIcons[name];
  return <Icon color={color} size={20} strokeWidth={1.7} />;
}

export function DashboardNavigator({
  displayName,
  onSignOut,
}: DashboardNavigatorProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>("Home");

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <View
            accessibilityLabel="Plotline logo placeholder"
            style={styles.brandMark}
          >
            <Text style={styles.brandMarkText}>▦</Text>
          </View>
          <Text style={styles.brandName}>Plotline</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View upcoming meetings"
          onPress={() => setActiveTab("Meetings")}
          style={styles.notificationButton}
        >
          <View style={styles.notificationIcon}>
            <Bell color={colors.text} size={23} strokeWidth={1.8} />
            <View style={styles.notificationBadge} />
          </View>
        </Pressable>
      </View>

      <View style={styles.main}>
        {activeTab === "Home" ? (
          <HomeScreen
            displayName={displayName}
            onViewCalendar={() => setActiveTab("Meetings")}
          />
        ) : activeTab === "Plots" ? (
          <PropertyInventoryScreen />
        ) : activeTab === "Clients" ? (
          <ClientsScreen />
        ) : (
          <TabPlaceholderScreen
            onSignOut={activeTab === "Account" ? onSignOut : undefined}
            tabLabel={activeTab}
          />
        )}
      </View>

      <View accessibilityRole="tablist" style={styles.bottomBar}>
        {tabs.map((tab) => {
          const isActive = activeTab === tab.label;
          const iconColor = isActive ? colors.green : colors.muted;
          return (
            <Pressable
              accessibilityRole="tab"
              accessibilityState={{ selected: isActive }}
              key={tab.label}
              onPress={() => setActiveTab(tab.label)}
              style={styles.tab}
            >
              <TabIcon color={iconColor} name={tab.icon} />
              <Text
                style={[styles.tabLabel, isActive && styles.activeTabLabel]}
              >
                {tab.label}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.background,
    flex: 1,
  },
  topBar: {
    alignItems: "center",
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: "row",
    height: 54,
    justifyContent: "space-between",
    paddingHorizontal: 8,
  },
  brand: {
    alignItems: "center",
    flexDirection: "row",
    gap: 8,
  },
  brandMark: {
    alignItems: "center",
    backgroundColor: colors.green,
    borderRadius: 7,
    height: 28,
    justifyContent: "center",
    width: 28,
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: "700",
  },
  brandName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
    letterSpacing: -0.4,
  },
  notificationButton: {
    alignItems: "center",
    height: 42,
    justifyContent: "center",
    width: 42,
  },
  notificationIcon: {
    height: 23,
    width: 23,
  },
  notificationBadge: {
    backgroundColor: "#B54708",
    borderRadius: 4,
    height: 8,
    position: "absolute",
    right: 0,
    top: 0,
    width: 8,
  },
  main: {
    flex: 1,
  },
  bottomBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-around",
    minHeight: 62,
    paddingBottom: 3,
    paddingTop: 6,
  },
  tab: {
    alignItems: "center",
    flex: 1,
    justifyContent: "center",
    gap: 2,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 10,
  },
  activeTabLabel: {
    color: colors.green,
    fontWeight: "600",
  },
});
