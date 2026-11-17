import { Metadata } from 'next';
import OrganizationsView from '@/components/admin/OrganizationsView';
export const metadata: Metadata = { title: 'Organizations | Admin Dashboard' };
export default function AdminOrganizationsPage() { return <OrganizationsView />; }
