import { Metadata } from 'next';
import BlogListView from '@/components/admin/BlogListView';

export const metadata: Metadata = {
  title: 'Blog | Admin Dashboard',
};

export default function AdminBlogPage() {
  return <BlogListView />;
}
