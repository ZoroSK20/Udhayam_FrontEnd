export interface SiteContent {
  name: string;
  tagline: string;
  description: string;
  EVENT_DATE: string;
  countdownTitle: string;
  spiderCountdownLabel: string;
  venue: {
    name: string;
    lat: number;
    lng: number;
  };
}
