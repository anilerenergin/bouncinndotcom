'use client';

import { useParams } from 'next/navigation';
import VenueCreateView from '@/components/admin/VenueCreateView';

/** Edit Venue = the full venue form (every field) in edit mode. */
export default function VenueEditView() {
  const params = useParams();
  return <VenueCreateView venueId={params.id as string} />;
}
