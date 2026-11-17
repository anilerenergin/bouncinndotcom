import { Metadata } from 'next';
import CronJobsView from '@/components/admin/CronJobsView';
export const metadata: Metadata = { title: 'Cron Jobs | Admin Dashboard' };
export default function AdminCronPage() { return <CronJobsView />; }
