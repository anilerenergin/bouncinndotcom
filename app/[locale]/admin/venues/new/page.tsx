import { Metadata } from 'next';
import VenueCreateView from '@/components/admin/VenueCreateView';
export const metadata: Metadata = { title: 'Add Venue | Admin Dashboard' };
export default function AdminNewVenuePage() { return <VenueCreateView />; }
