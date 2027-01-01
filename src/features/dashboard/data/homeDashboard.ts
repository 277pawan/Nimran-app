export type ScheduleItem = {
  title: string;
  person: string;
  type: string;
  property: string;
  location: string;
  date: string;
  time: string;
};

export type RecentVisits = {
  title: string;
  person: string;
  description: string;
  lan: number;
  lat: number;
};

export const dashboardStats = [
  { label: "Active clients", value: "4", detail: "33% converted of 6" },
  { label: "Available plots", value: "30", detail: "of 36 total · 0 locked" },
  {
    label: "Wallet balance",
    value: "7.2k",
    detail: "$13,650 pending (booked)",
  },
  { label: "Upcoming meetings", value: "4", detail: "0 today · 1 due" },
];

export const upcomingSchedule: ScheduleItem[] = [
  {
    title: "Block A East-Facing Walkthrough",
    person: "Hannah Gallagher",
    type: "Site Visit",
    property: "Greenfield Meadows",
    location: "Greenfield Sales Pavilion, Gate 1",
    date: "Dec 22",
    time: "10:30 AM",
  },
  {
    title: "Installment Schedule Review",
    person: "Marcus Holloway",
    type: "Client Call",
    property: "Crestview Heights",
    location: "Phone / WhatsApp Call",
    date: "Dec 22",
    time: "3:00 PM",
  },
  {
    title: "Broker Intro & Setback Briefing",
    person: "Priya Sharma",
    type: "Meeting",
    property: "North Austin",
    location: "Plotline Sales Office",
    date: "Dec 23",
    time: "11:00 AM",
  },
];

export const recentVisits: RecentVisits[] = [
  {
    title: "Greenfield Meadows",
    person: "Hanna Garlberg",
    description: "this is very beautiful place.",
    lan: 30.2,
    lat: 40.122,
  },

  {
    title: "SunField Meadows",
    person: "Hanna Garlberg",
    description: "this is very beautiful place.",
    lan: 30.2,
    lat: 40.122,
  },
];
