import { Metadata } from 'next';
import PromoCodesView from '@/components/admin/PromoCodesView';
export const metadata: Metadata = { title: 'Promo Codes | Admin Dashboard' };
export default function AdminPromoCodesPage() { return <PromoCodesView />; }
