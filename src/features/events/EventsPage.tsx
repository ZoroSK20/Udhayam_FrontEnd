import { EventsSection } from '../home/EventsSection';
import './events-page.css';

export function EventsPage() {
  return (
    <div className="events-page">
      <div className="events-page-top" aria-hidden="true" />
      <EventsSection />
    </div>
  );
}
