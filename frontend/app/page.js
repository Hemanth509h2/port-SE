import { notFound } from 'next/navigation';
import Site3D from '@/components/s3/Site3D';
import { loadPage, pageMetadata } from '@/lib/server';

export const dynamic = 'force-dynamic';

export async function generateMetadata() {
  return pageMetadata(await loadPage('home'));
}

export default async function Home() {
  const data = await loadPage('home');
  if (!data) notFound();
  return <Site3D global={data.global} page={data.page} />;
}
