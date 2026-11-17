import { Metadata } from 'next';
import GuestRequestsView from '@/components/admin/GuestRequestsView';
export const metadata: Metadata = { title: 'Guest Requests | Admin Dashboard' };
export default function AdminGuestsPage() { return <GuestRequestsView />; }
