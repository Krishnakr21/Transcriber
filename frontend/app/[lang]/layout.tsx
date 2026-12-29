import RootShell, { siteMetadata } from '../../components/RootShell';
import { isLocale, LOCALES } from '../../lib/i18n/locales';
import { notFound } from 'next/navigation';

export { viewport } from '../../components/RootShell';

interface Props {
  children: React.ReactNode;
  params: Promise<{ lang: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(LOCALES).filter((lang) => lang !== 'en').map((lang) => ({ lang }));

export async function generateMetadata({ params }: Props) {
  const { lang } = await params;
  return isLocale(lang) ? siteMetadata(lang) : {};
}

export default async function Layout({ children, params }: Props) {
  const { lang } = await params;
  if (!isLocale(lang) || lang === 'en') notFound();
  return <RootShell locale={lang}>{children}</RootShell>;
}
