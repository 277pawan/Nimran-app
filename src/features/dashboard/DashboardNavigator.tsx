import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { colors } from '../../theme';
import { HomeScreen } from './screens/HomeScreen';
import { TabPlaceholderScreen } from './screens/TabPlaceholderScreen';

export type DashboardTab = 'Home' | 'Leads' | 'Meetings' | 'Plots' | 'Account';

type DashboardNavigatorProps = {
  displayName: string;
  onSignOut: () => void;
};

const tabs: { label: DashboardTab; icon: 'home' | 'leads' | 'meetings' | 'plots' | 'account' }[] = [
  { label: 'Home', icon: 'home' },
  { label: 'Leads', icon: 'leads' },
  { label: 'Meetings', icon: 'meetings' },
  { label: 'Plots', icon: 'plots' },
  { label: 'Account', icon: 'account' },
];

function TabIcon({ name, color }: { name: (typeof tabs)[number]['icon']; color: string }) {
  if (name === 'home') {
    return (
      <Svg height={20} viewBox="0 0 24 24" width={20}>
        <Rect fill="none" height={7} rx={1} stroke={color} strokeWidth={1.7} width={7} x={3} y={3} />
        <Rect fill="none" height={7} rx={1} stroke={color} strokeWidth={1.7} width={7} x={14} y={3} />
        <Rect fill="none" height={7} rx={1} stroke={color} strokeWidth={1.7} width={7} x={3} y={14} />
        <Rect fill="none" height={7} rx={1} stroke={color} strokeWidth={1.7} width={7} x={14} y={14} />
      </Svg>
    );
  }
  if (name === 'leads') {
    return (
      <Svg height={20} viewBox="0 0 24 24" width={20}>
        <Circle cx={9} cy={8} fill="none" r={3.5} stroke={color} strokeWidth={1.7} />
        <Path d="M2.8 20c.5-3.1 2.7-5 6.2-5s5.7 1.9 6.2 5M16 5a3.5 3.5 0 0 1 0 6.9M17 15c2.4.4 3.8 2 4.2 4.3" fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.7} />
      </Svg>
    );
  }
  if (name === 'meetings') {
    return (
      <Svg height={20} viewBox="0 0 24 24" width={20}>
        <Rect fill="none" height={17} rx={2} stroke={color} strokeWidth={1.7} width={18} x={3} y={5} />
        <Path d="M7 3v4M17 3v4M3 10h18" fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.7} />
      </Svg>
    );
  }
  if (name === 'plots') {
    return (
      <Svg height={20} viewBox="0 0 24 24" width={20}>
        <Path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15" fill="none" stroke={color} strokeLinejoin="round" strokeWidth={1.7} />
      </Svg>
    );
  }
  return (
    <Svg height={20} viewBox="0 0 24 24" width={20}>
      <Circle cx={12} cy={8} fill="none" r={4} stroke={color} strokeWidth={1.7} />
      <Path d="M4.5 21c.6-4 3.1-6 7.5-6s6.9 2 7.5 6" fill="none" stroke={color} strokeLinecap="round" strokeWidth={1.7} />
    </Svg>
  );
}

export function DashboardNavigator({ displayName, onSignOut }: DashboardNavigatorProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('Home');

  return (
    <View style={styles.container}>
      <View style={styles.topBar}>
        <View style={styles.brand}>
          <View accessibilityLabel="Plotline logo placeholder" style={styles.brandMark}>
            <Text style={styles.brandMarkText}>▦</Text>
          </View>
          <Text style={styles.brandName}>Plotline</Text>
        </View>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="View upcoming meetings"
          onPress={() => setActiveTab('Meetings')}
          style={styles.notificationButton}
        >
          <Svg height={23} viewBox="0 0 24 24" width={23}>
            <Path d="M18 9a6 6 0 0 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9ZM10 21h4" fill="none" stroke={colors.text} strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.8} />
            <Circle cx={19} cy={5} fill="#B54708" r={4} />
          </Svg>
        </Pressable>
      </View>

      <View style={styles.main}>
        {activeTab === 'Home' ? (
          <HomeScreen displayName={displayName} onViewCalendar={() => setActiveTab('Meetings')} />
        ) : (
          <TabPlaceholderScreen
            onSignOut={activeTab === 'Account' ? onSignOut : undefined}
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
              <Text style={[styles.tabLabel, isActive && styles.activeTabLabel]}>{tab.label}</Text>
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
    alignItems: 'center',
    backgroundColor: colors.surface,
    borderBottomColor: colors.border,
    borderBottomWidth: 1,
    flexDirection: 'row',
    height: 54,
    justifyContent: 'space-between',
    paddingHorizontal: 8,
  },
  brand: {
    alignItems: 'center',
    flexDirection: 'row',
    gap: 8,
  },
  brandMark: {
    alignItems: 'center',
    backgroundColor: colors.green,
    borderRadius: 7,
    height: 28,
    justifyContent: 'center',
    width: 28,
  },
  brandMarkText: {
    color: colors.white,
    fontSize: 17,
    fontWeight: '700',
  },
  brandName: {
    color: colors.text,
    fontSize: 16,
    fontWeight: '700',
    letterSpacing: -0.4,
  },
  notificationButton: {
    alignItems: 'center',
    height: 42,
    justifyContent: 'center',
    width: 42,
  },
  main: {
    flex: 1,
  },
  bottomBar: {
    backgroundColor: colors.surface,
    borderTopColor: colors.border,
    borderTopWidth: 1,
    flexDirection: 'row',
    justifyContent: 'space-around',
    minHeight: 62,
    paddingBottom: 3,
    paddingTop: 6,
  },
  tab: {
    alignItems: 'center',
    flex: 1,
    justifyContent: 'center',
    gap: 2,
  },
  tabLabel: {
    color: colors.muted,
    fontSize: 10,
  },
  activeTabLabel: {
    color: colors.green,
    fontWeight: '600',
  },
});
