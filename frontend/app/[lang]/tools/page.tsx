import { toolsMetadata, ToolsPage } from '../../../components/pages';
import type { Locale } from '../../../lib/i18n/locales';

interface Props {
  params: Promise<{ lang: string }>;
}

export const generateMetadata = async ({ params }: Props) => toolsMetadata((await params).lang as Locale);

export default async function Page({ params }: Props) {
  return <ToolsPage locale={(await params).lang as Locale} />;
}
