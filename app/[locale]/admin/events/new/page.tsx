import { Metadata } from 'next';
import EventCreateView from '@/components/admin/EventCreateView';
export const metadata: Metadata = { title: 'Add Event | Admin Dashboard' };
export default function AdminNewEventPage() { return <EventCreateView />; }
