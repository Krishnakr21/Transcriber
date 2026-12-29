import { toolMetadata, ToolPage, toolSlugs } from '../../../../components/pages';
import type { Locale } from '../../../../lib/i18n/locales';

interface Props {
  params: Promise<{ lang: string; slug: string }>;
}

export const dynamicParams = false;
export const generateStaticParams = ({ params }: { params: { lang: string } }) => toolSlugs(params.lang as Locale);

export async function generateMetadata({ params }: Props) {
  const { lang, slug } = await params;
  return toolMetadata(lang as Locale, slug);
}

export default async function Page({ params }: Props) {
  const { lang, slug } = await params;
  return <ToolPage locale={lang as Locale} slug={slug} />;
}
