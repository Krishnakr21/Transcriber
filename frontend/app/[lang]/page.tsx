import { homeMetadata, HomePage } from '../../components/pages';
import type { Locale } from '../../lib/i18n/locales';

interface Props {
  params: Promise<{ lang: string }>;
}

export const generateMetadata = async ({ params }: Props) => homeMetadata((await params).lang as Locale);

export default async function Page({ params }: Props) {
  return <HomePage locale={(await params).lang as Locale} />;
}
