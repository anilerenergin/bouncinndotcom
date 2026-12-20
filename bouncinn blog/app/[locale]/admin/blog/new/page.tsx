import { Metadata } from 'next';
import BlogEditView from '@/components/admin/BlogEditView';

export const metadata: Metadata = {
  title: 'New post | Admin Dashboard',
};

export default function AdminBlogNewPage() {
  return <BlogEditView />;
}
