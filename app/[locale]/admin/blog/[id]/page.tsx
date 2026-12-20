import { Metadata } from 'next';
import BlogEditView from '@/components/admin/BlogEditView';

export const metadata: Metadata = {
  title: 'Edit post | Admin Dashboard',
};

export default async function AdminBlogEditPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BlogEditView id={id} />;
}
