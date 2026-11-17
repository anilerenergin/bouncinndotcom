'use client';

import { useParams } from 'next/navigation';
import EventCreateView from '@/components/admin/EventCreateView';

/** Edit Event = the full event form (every field) in edit mode. */
export default function EventEditView() {
  const params = useParams();
  return <EventCreateView eventId={params.id as string} />;
}
