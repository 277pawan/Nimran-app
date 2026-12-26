import { ScrollView, StyleSheet, Text, View } from "react-native";
import { colors } from "../../../theme";
import {
  dashboardStats,
  recentVisits,
  upcomingSchedule,
} from "../data/homeDashboard";

type HomeScreenProps = {
  displayName: string;
  onViewCalendar: () => void;
};

export function HomeScreen({ displayName, onViewCalendar }: HomeScreenProps) {
  const today = new Date().toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
  });

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={styles.greeting}>Good day, {displayName}</Text>
      <Text style={styles.subtitle}>
        Here is your sales pipeline, schedule, and inventory snapshot for{" "}
        {today}.
      </Text>

      <View style={styles.statsGrid}>
        {dashboardStats.map((stat) => (
          <View key={stat.label} style={styles.statCard}>
            <Text style={styles.statLabel}>{stat.label}</Text>
            <Text
              style={[
                styles.statValue,
                stat.label === "Wallet balance" && styles.walletValue,
              ]}
            >
              {stat.value}
            </Text>
            <Text
              style={[
                styles.statDetail,
                stat.label === "Wallet balance" && styles.walletDetail,
              ]}
            >
              {stat.detail}
            </Text>
          </View>
        ))}
      </View>

      <View style={styles.scheduleCard}>
        <View style={styles.scheduleHeader}>
          <View style={styles.scheduleHeadingCopy}>
            <Text style={styles.scheduleTitle}>Upcoming schedule</Text>
            <Text style={styles.scheduleSubtitle}>
              Next client calls and site walkthroughs
            </Text>
          </View>
          <Text onPress={onViewCalendar} style={styles.calendarLink}>
            View calendar
          </Text>
        </View>
        {upcomingSchedule.map((item) => (
          <View key={item.title} style={styles.scheduleItem}>
            <View style={styles.scheduleItemCopy}>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemDetail}>
                {item.person} · {item.type} · {item.property}
              </Text>
              <Text style={styles.itemLocation}>⌖ {item.location}</Text>
            </View>
            <View style={styles.dateTime}>
              <Text style={styles.date}>{item.date}</Text>
              <Text style={styles.time}>▦ {item.time}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.scheduleCard}>
        <View style={styles.scheduleHeader}>
          <View style={styles.scheduleHeadingCopy}>
            <Text style={styles.scheduleTitle}>Recent site visits</Text>
            <Text style={styles.scheduleSubtitle}>
              GPS-tagged field records with photos
            </Text>
          </View>
          <Text onPress={onViewCalendar} style={styles.calendarLink}>
            All visits
          </Text>
        </View>
        {recentVisits.map((item) => (
          <View key={item.title} style={styles.recentVisitsItem}>
            <View style={styles.scheduleItemCopy}>
              <Text style={styles.itemDetail}>{item.person}</Text>
              <Text style={styles.itemTitle}>{item.title}</Text>
              <Text style={styles.itemDetail}>{item.description}</Text>

              <Text style={styles.time}>
                {item.lat} &nbsp; {item.lan}
              </Text>
            </View>
            <View style={styles.location}></View>
          </View>
        ))}
      </View>

      <Text style={styles.demoNote}>
        Preview data only · Connect your employee portal API to load live sales
        data.
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingBottom: 20,
    paddingHorizontal: 14,
    paddingTop: 21,
  },
  greeting: {
    color: colors.text,
    fontSize: 23,
    fontWeight: "700",
    letterSpacing: -0.5,
  },
  subtitle: {
    color: colors.muted,
    fontSize: 14,
    lineHeight: 20,
    marginTop: 4,
  },
  statsGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    marginTop: 22,
    rowGap: 12,
  },
  statCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    minHeight: 110,
    padding: 16,
    width: "48.5%",
  },
  statLabel: {
    color: colors.muted,
    fontSize: 12,
  },
  statValue: {
    color: colors.text,
    fontSize: 24,
    fontWeight: "700",
    marginTop: 8,
  },
  walletValue: {
    color: colors.green,
  },
  statDetail: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 15,
    marginTop: 3,
  },
  walletDetail: {
    color: "#B54708",
  },
  scheduleCard: {
    backgroundColor: colors.surface,
    borderColor: colors.border,
    borderRadius: 16,
    borderWidth: 1,
    marginTop: 20,
    paddingHorizontal: 16,
    paddingTop: 18,
  },
  scheduleHeader: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 12,
  },
  scheduleHeadingCopy: {
    flex: 1,
  },
  scheduleTitle: {
    color: colors.text,
    fontSize: 16,
    fontWeight: "700",
  },
  scheduleSubtitle: {
    color: colors.muted,
    fontSize: 11,
    marginTop: 3,
  },
  calendarLink: {
    color: colors.green,
    fontSize: 11,
    fontWeight: "600",
    paddingLeft: 8,
  },
  scheduleItem: {
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 13,
  },
  recentVisitsItem: {
    backgroundColor: colors.cardsBackground,
    borderColor: colors.border,
    borderWidth: 1,
    borderRadius: 12,
    padding: 10,
    marginVertical: 8,
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 13,
  },
  scheduleItemCopy: {
    flex: 1,
    paddingRight: 6,
  },
  itemTitle: {
    color: colors.text,
    fontSize: 13,
    fontWeight: "700",
  },
  itemDetail: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  itemLocation: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    marginTop: 4,
  },
  dateTime: {
    alignItems: "flex-end",
    minWidth: 70,
  },
  date: {
    color: colors.text,
    fontSize: 11,
    fontWeight: "600",
  },
  location: {
    display: "flex",
    flexDirection: "column",
    minWidth: 70,
  },
  time: {
    color: colors.muted,
    fontSize: 10,
    marginTop: 3,
  },
  demoNote: {
    color: colors.muted,
    fontSize: 11,
    lineHeight: 16,
    paddingHorizontal: 4,
    paddingTop: 14,
  },
});
